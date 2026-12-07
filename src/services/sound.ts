import { Platform } from 'react-native';
import {
  VOICE_CLIPS,
  VOICE_SPRITE_URLS,
  VoiceClipRef,
  VoiceSpriteId,
} from './voiceManifest';

/**
 * Pure Web Audio API sound & Whit's excited kid voice engine for Whit's World.
 * - Crisp 44.1kHz / 96kbps MP3 voice sprites (generated via ElevenLabs, OpenAI
 *   gpt-4o-mini-tts, or Edge TTS) decoded into Web Audio AudioBuffers for instant
 *   0ms speech across all 20 games.
 * - Gentle, warm marimba/xylophone & multi-instrument synths designed for toddlers.
 * - No harsh buzzers or error sounds.
 * - Automatic natural-voice Web Speech API fallback if an unrecorded phrase is spoken.
 */

type AudioCtx = AudioContext;

const DIGIT_TO_WORD: Record<string, string> = {
  '1': 'one',
  '2': 'two',
  '3': 'three',
  '4': 'four',
  '5': 'five',
  '6': 'six',
  '7': 'seven',
  '8': 'eight',
  '9': 'nine',
  '10': 'ten',
};

function normalizeSpeechKey(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/\u2019/g, "'")
    .replace(/[^a-z0-9' ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

interface ScheduledClip {
  ref: VoiceClipRef;
  gapAfter: number;
}

/**
 * Resolves any spoken game prompt into one or more studio neural voice clips.
 * Returns null only if a phrase cannot be fully satisfied by our bundled sprites.
 */
function resolveVoiceClips(phrase: string): ScheduledClip[] | null {
  const fullKey = normalizeSpeechKey(phrase);
  if (!fullKey) return null;

  const exact = VOICE_CLIPS[fullKey];
  if (exact) {
    return [{ ref: exact, gapAfter: 0 }];
  }

  // Split multi-sentence prompts (e.g. "That's Blue! Find Red!" or "Three! 3 Monkeys!")
  const rawParts = phrase
    .split(/[.!?]+/)
    .map((p) => normalizeSpeechKey(p))
    .filter(Boolean);

  if (rawParts.length === 0) return null;

  const clips: ScheduledClip[] = [];

  for (let i = 0; i < rawParts.length; i++) {
    const part = rawParts[i];
    const isLastPart = i === rawParts.length - 1;
    const sentenceGap = isLastPart ? 0 : 0.085;

    // Direct match for this sentence
    const direct = VOICE_CLIPS[part];
    if (direct) {
      clips.push({ ref: direct, gapAfter: sentenceGap });
      continue;
    }

    // Standalone digit -> number word ("3" -> "three")
    if (DIGIT_TO_WORD[part] && VOICE_CLIPS[DIGIT_TO_WORD[part]]) {
      clips.push({ ref: VOICE_CLIPS[DIGIT_TO_WORD[part]], gapAfter: sentenceGap });
      continue;
    }

    // "match 3" -> "match three"
    const matchNum = part.match(/^match (\d+)$/);
    if (matchNum) {
      const w = DIGIT_TO_WORD[matchNum[1]];
      if (w && VOICE_CLIPS[`match ${w}`]) {
        clips.push({ ref: VOICE_CLIPS[`match ${w}`], gapAfter: sentenceGap });
        continue;
      }
    }

    // "<count> <animal>" e.g. "3 monkeys" or "1 lion"
    const countNoun = part.match(/^(\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s+(.+)$/);
    if (countNoun) {
      const numWord = DIGIT_TO_WORD[countNoun[1]] || countNoun[1];
      const nounKey = countNoun[2];
      const numClip = VOICE_CLIPS[numWord];
      const nounClip = VOICE_CLIPS[nounKey];
      if (numClip && nounClip) {
        clips.push({ ref: numClip, gapAfter: 0.025 });
        clips.push({ ref: nounClip, gapAfter: sentenceGap });
        continue;
      }
    }

    // Unknown segment -> fall back cleanly
    return null;
  }

  return clips.length > 0 ? clips : null;
}

class SoundEngine {
  private ctx: AudioCtx | null = null;
  private muted = false;
  private spriteBytes = new Map<VoiceSpriteId, Promise<ArrayBuffer | null>>();
  private spriteBuffers = new Map<VoiceSpriteId, AudioBuffer>();
  private spriteDecoding = new Map<VoiceSpriteId, Promise<AudioBuffer | null>>();
  private activeVoiceNodes: { source: AudioBufferSourceNode; gain: GainNode; endTime: number }[] = [];
  private activeVoiceEndTime = 0;
  private speechToken = 0;
  private pendingVoiceDecodes = 0;
  private voiceChain: Promise<void> = Promise.resolve();
  private noiseBuffer: AudioBuffer | null = null;

  constructor() {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      try {
        const saved = window.localStorage.getItem('whits_world_muted');
        if (saved === 'true') {
          this.muted = true;
        }
      } catch {
        // Ignore storage errors in private browsing
      }
      // Quietly prefetch only the core voice sprite after first paint (keeps Home images & boot fast)
      setTimeout(() => {
        if (!this.muted) {
          void this.fetchSpriteBytes('core');
        }
      }, 700);
    }
  }

  private fetchSpriteBytes(id: VoiceSpriteId): Promise<ArrayBuffer | null> {
    if (this.spriteBuffers.has(id)) {
      return Promise.resolve(null);
    }
    const existing = this.spriteBytes.get(id);
    if (existing) return existing;

    const url = VOICE_SPRITE_URLS[id];
    const req = fetch(url)
      .then((res) => (res.ok ? res.arrayBuffer() : null))
      .catch(() => null);
    this.spriteBytes.set(id, req);
    return req;
  }

  private async getSpriteBuffer(id: VoiceSpriteId, ctx: AudioCtx): Promise<AudioBuffer | null> {
    const cached = this.spriteBuffers.get(id);
    if (cached) return cached;

    const inFlight = this.spriteDecoding.get(id);
    if (inFlight) return inFlight;

    const decodePromise = (async () => {
      const raw = await this.fetchSpriteBytes(id);
      if (!raw) return null;
      try {
        // Always copy the ArrayBuffer because decodeAudioData detaches its input
        const buf = await ctx.decodeAudioData(raw.slice(0));
        this.spriteBuffers.set(id, buf);
        // Release raw compressed bytes from RAM once decoded into AudioBuffer
        this.spriteBytes.delete(id);
        return buf;
      } catch {
        return null;
      } finally {
        this.spriteDecoding.delete(id);
      }
    })();

    this.spriteDecoding.set(id, decodePromise);
    return decodePromise;
  }

  /** Proactively warm the voice sprite(s) needed by a specific game on launch (0ms first prompt, low RAM) */
  public warmSpritesForGame(gameId: string): void {
    if (this.muted || Platform.OS !== 'web' || typeof window === 'undefined') {
      return;
    }
    const needed: VoiceSpriteId[] = ['core'];
    if (gameId === 'color-match' || gameId === 'color-line-match' || gameId === 'zoo-coloring') {
      needed.push('colors');
    } else if (gameId === 'number-count' || gameId === 'number-line-match') {
      needed.push('numbers');
    } else if (gameId === 'letter-safari' || gameId === 'letter-line-match') {
      needed.push('letters');
    } else if (gameId === 'trace-trail') {
      needed.push('letters', 'numbers');
    } else if (gameId === 'shape-safari') {
      needed.push('shapes');
    }

    const ctx = this.ctx;
    for (const id of needed) {
      if (this.spriteBuffers.has(id)) continue;
      if (ctx) {
        void this.getSpriteBuffer(id, ctx);
      } else {
        void this.fetchSpriteBytes(id);
      }
    }
  }

  /** Proactively fetch & decode the dedicated ElevenLabs Storybook narration sprite on-demand */
  public warmStorySprite(): void {
    if (this.muted || Platform.OS !== 'web' || typeof window === 'undefined') {
      return;
    }
    const id: VoiceSpriteId = 'story';
    if (this.spriteBuffers.has(id)) return;
    if (this.ctx) {
      void this.getSpriteBuffer(id, this.ctx);
    } else {
      void this.fetchSpriteBytes(id);
    }
  }

  private stopActiveVoice(): void {
    const ctx = this.ctx;
    const now = ctx ? ctx.currentTime : 0;
    for (const item of this.activeVoiceNodes) {
      try {
        if (ctx) {
          item.gain.gain.cancelScheduledValues(now);
          item.gain.gain.setValueAtTime(Math.max(0.0001, item.gain.gain.value), now);
          item.gain.gain.linearRampToValueAtTime(0.0001, now + 0.015);
          item.source.stop(now + 0.02);
        } else {
          item.source.stop();
        }
      } catch {
        // Ignore already-stopped AudioBufferSourceNodes
      }
    }
    this.activeVoiceNodes = [];
    this.activeVoiceEndTime = 0;

    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.speechSynthesis) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
  }

  /** Cleanly stops any active or queued voice speech (e.g. when returning to Home) */
  public stopVoice(): void {
    this.speechToken += 1;
    this.stopActiveVoice();
    this.voiceChain = Promise.resolve();
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) {
      this.speechToken += 1;
      this.stopActiveVoice();
    }
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      try {
        window.localStorage.setItem('whits_world_muted', String(muted));
      } catch {
        // Ignore storage errors
      }
    }
  }

  private getContext(): AudioCtx | null {
    if (this.muted || Platform.OS !== 'web' || typeof window === 'undefined') {
      return null;
    }
    if (!this.ctx) {
      const AudioContextClass =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioContextClass) {
        return null;
      }
      this.ctx = new AudioContextClass();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  /**
   * Call on first user touch/tap to unlock iOS/Android Web Audio cleanly
   * and warm up the core neural voice sprite (topic sprites load on-demand per game).
   */
  public unlock(): void {
    const ctx = this.getContext();
    if (ctx) {
      void this.getSpriteBuffer('core', ctx);
    }
  }

  private playTone(
    freq: number,
    startOffset: number,
    duration: number,
    volume = 0.16,
    type: OscillatorType = 'sine',
    slideToFreq?: number
  ): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideToFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(slideToFreq, now + duration);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  /** Soft bubbly marimba pop when picking up or tapping a piece */
  public playPop(): void {
    this.playTone(440, 0, 0.11, 0.14, 'sine', 620);
  }

  /** Light wooden tap for buttons and Peek-a-Boo card flips */
  public playCardFlip(): void {
    this.playTone(360, 0, 0.08, 0.12, 'triangle', 520);
  }

  /** Cozy picture-book paper page turn swoosh with a gentle storybook chime */
  public playPageTurn(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Soft two-stage paper rustle sweep across the crease
    this.playFilteredNoise(ctx, now, 0.14, 0.14, 'bandpass', 1200, 1.4);
    this.playFilteredNoise(ctx, now + 0.075, 0.16, 0.11, 'bandpass', 2350, 1.8);
    // Warm gentle harp sparkle as the new illustrated page settles
    this.playTone(587.33, 0.11, 0.24, 0.075, 'sine'); // D5
    this.playTone(880.0, 0.17, 0.28, 0.06, 'sine'); // A5
  }

  /** Cheerful rising 2-note chime when a piece snaps into place */
  public playSnap(): void {
    this.playTone(523.25, 0, 0.14, 0.16, 'triangle'); // C5
    this.playTone(659.25, 0.08, 0.22, 0.18, 'sine'); // E5
    this.playTone(1046.5, 0.08, 0.18, 0.06, 'sine'); // C6 shimmer
  }

  /** Warm hollow birch woodblock tap when picking up a wooden puzzle piece */
  public playWoodTap(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playTone(340, 0, 0.045, 0.14, 'triangle', 220);
    this.playFilteredNoise(ctx, now, 0.025, 0.09, 'bandpass', 1100, 2.2);
  }

  /** Satisfying Montessori wooden "clack-thunk" + cheerful sparkle chime when a wooden piece seats into the board */
  public playWoodSnap(): void {
    const ctx = this.getContext();
    if (ctx) {
      const now = ctx.currentTime;
      // Crisp hardwood clack transient + hollow wooden board body thump
      this.playFilteredNoise(ctx, now, 0.032, 0.18, 'bandpass', 1450, 2.0);
      this.playTone(235, 0, 0.065, 0.22, 'triangle', 130);
      this.playTone(470, 0.008, 0.04, 0.11, 'sine', 340);
    }
    // Warm rising chime right after the wood clack
    this.playTone(523.25, 0.055, 0.14, 0.14, 'triangle'); // C5
    this.playTone(659.25, 0.125, 0.22, 0.16, 'sine'); // E5
    this.playTone(1046.5, 0.13, 0.18, 0.055, 'sine'); // C6 shimmer
  }

  /** Bright triad sparkle when matching a pair */
  public playMatch(): void {
    this.playTone(523.25, 0, 0.14, 0.15, 'triangle'); // C5
    this.playTone(659.25, 0.08, 0.14, 0.15, 'triangle'); // E5
    this.playTone(783.99, 0.16, 0.28, 0.17, 'sine'); // G5
  }

  /** Gentle soft wooden bounce when a piece returns (never harsh!) */
  public playGentleBounce(): void {
    this.playTone(310, 0, 0.14, 0.11, 'sine', 245);
    this.playTone(260, 0.09, 0.12, 0.08, 'sine', 290);
  }

  /** Playful gorilla giggle / happy bounce when tapping Whit */
  public playGorillaGiggle(): void {
    this.playTone(392, 0, 0.09, 0.13, 'triangle', 494);
    this.playTone(494, 0.09, 0.09, 0.13, 'triangle', 587);
    this.playTone(587, 0.18, 0.16, 0.15, 'sine', 659);
  }

  /** Sparkling underwater bubble pop with rising pitch */
  public playBubblePop(step = 0): void {
    const base = 420 + Math.min(step, 8) * 55;
    this.playTone(base, 0, 0.11, 0.16, 'sine', base * 1.9);
    this.playTone(base * 2.1, 0.04, 0.14, 0.07, 'triangle');
  }

  /** Warm resonant wooden jungle xylophone / marimba note */
  public playNote(freq: number): void {
    this.playTone(freq, 0, 0.34, 0.18, 'triangle');
    this.playTone(freq * 2, 0, 0.18, 0.06, 'sine');
    this.playTone(freq * 3, 0, 0.09, 0.025, 'sine');
  }

  /** Bright sunlit harp sparkle when toddlers tap the sun, rainbow, or flowers in Storytime */
  public playSunChime(): void {
    this.playTone(523.25, 0, 0.24, 0.11, 'sine'); // C5
    this.playTone(659.25, 0.06, 0.26, 0.11, 'sine'); // E5
    this.playTone(783.99, 0.12, 0.3, 0.12, 'triangle'); // G5
    this.playTone(1046.5, 0.18, 0.36, 0.09, 'sine'); // C6
  }

  /** Dreamy soft music-box / kalimba lullaby chord for Whit's Starlight Story moon & stars */
  public playLullabyChime(): void {
    this.playTone(392.0, 0, 0.42, 0.095, 'sine'); // G4
    this.playTone(493.88, 0.09, 0.44, 0.095, 'sine'); // B4
    this.playTone(587.33, 0.18, 0.48, 0.1, 'sine'); // D5
    this.playTone(783.99, 0.27, 0.54, 0.08, 'sine'); // G5
  }

  private getNoiseBuffer(ctx: AudioCtx): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const len = Math.floor(ctx.sampleRate * 0.6);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buf;
    return buf;
  }

  private playFilteredNoise(
    ctx: AudioCtx,
    startTime: number,
    duration: number,
    volume: number,
    filterType: BiquadFilterType,
    freq: number,
    q = 1.2
  ): void {
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(freq, startTime);
    filter.Q.setValueAtTime(q, startTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0008, startTime + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    src.start(startTime);
    src.stop(startTime + duration + 0.02);
  }

  /** Warm storybook grand piano note with gentle felt-hammer attack and harmonic decay */
  public playPianoNote(freq: number, startOffset = 0): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime + startOffset;

    const partials: [OscillatorType, number, number, number][] = [
      ['triangle', 1, 0.2, 0.65],
      ['sine', 2, 0.085, 0.42],
      ['sine', 3, 0.035, 0.24],
    ];
    for (const [type, mult, vol, dur] of partials) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq * mult, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }
    // Subtle wooden piano hammer knock
    this.playFilteredNoise(ctx, now, 0.024, 0.045, 'bandpass', Math.min(2800, freq * 3.5), 1.8);
  }

  /** Synthesized Zoo Band drum kit & hand-percussion voices */
  public playDrum(
    part: 'kick' | 'snare' | 'hihat' | 'tomHigh' | 'tomLow' | 'crash' | 'bongo' | 'cowbell',
    volumeScale = 1
  ): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const v = Math.max(0.2, Math.min(1.2, volumeScale));

    switch (part) {
      case 'kick': {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(148, now);
        osc.frequency.exponentialRampToValueAtTime(44, now + 0.16);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.32 * v, now + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.26);
        break;
      }
      case 'snare': {
        this.playFilteredNoise(ctx, now, 0.17, 0.22 * v, 'highpass', 1400, 0.8);
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(205, now);
        osc.frequency.exponentialRampToValueAtTime(118, now + 0.09);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.18 * v, now + 0.005);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.14);
        break;
      }
      case 'hihat': {
        this.playFilteredNoise(ctx, now, 0.075, 0.14 * v, 'highpass', 6200, 1.4);
        break;
      }
      case 'crash': {
        this.playFilteredNoise(ctx, now, 0.48, 0.2 * v, 'highpass', 4200, 0.7);
        this.playFilteredNoise(ctx, now, 0.34, 0.11 * v, 'bandpass', 7600, 1.8);
        break;
      }
      case 'tomHigh': {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(265, now);
        osc.frequency.exponentialRampToValueAtTime(145, now + 0.18);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.24 * v, now + 0.007);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.24);
        break;
      }
      case 'tomLow': {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(175, now);
        osc.frequency.exponentialRampToValueAtTime(92, now + 0.21);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.26 * v, now + 0.007);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.28);
        break;
      }
      case 'bongo': {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(380, now);
        osc.frequency.exponentialRampToValueAtTime(240, now + 0.11);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.22 * v, now + 0.005);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.17);
        this.playFilteredNoise(ctx, now, 0.025, 0.07 * v, 'bandpass', 1800, 2);
        break;
      }
      case 'cowbell': {
        const freqs = [545, 815];
        for (const f of freqs) {
          const osc = ctx.createOscillator();
          const filter = ctx.createBiquadFilter();
          const gain = ctx.createGain();
          osc.type = 'square';
          osc.frequency.setValueAtTime(f, now);
          filter.type = 'bandpass';
          filter.frequency.setValueAtTime(700, now);
          filter.Q.setValueAtTime(2.2, now);
          gain.gain.setValueAtTime(0.001, now);
          gain.gain.linearRampToValueAtTime(0.09 * v, now + 0.005);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
          osc.connect(filter);
          filter.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.2);
        }
        break;
      }
    }
  }

  /** Plucked acoustic guitar / ukulele string with bright lowpass pluck envelope */
  public playGuitarNote(freq: number, startOffset = 0): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime + startOffset;

    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, now);
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(3400, freq * 7), now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(520, freq * 1.9), now + 0.32);
    filter.Q.setValueAtTime(1.5, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.16, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.72);

    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0.32, now);

    osc.connect(filter);
    osc2.connect(subGain);
    subGain.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc2.start(now);
    osc.stop(now + 0.75);
    osc2.stop(now + 0.75);
  }

  /** Joyful strummed guitar chord across multiple strings */
  public playGuitarStrum(freqs: number[]): void {
    freqs.forEach((f, i) => {
      this.playGuitarNote(f, i * 0.032);
    });
  }

  /** Cheerful brassy trumpet note with dynamic horn swell and playful vibrato */
  public playTrumpetNote(freq: number, startOffset = 0): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime + startOffset;

    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, now);

    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(5.6, now);
    lfoGain.gain.setValueAtTime(freq * 0.012, now);
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(480, now);
    filter.frequency.linearRampToValueAtTime(Math.min(2800, freq * 4.2), now + 0.07);
    filter.frequency.exponentialRampToValueAtTime(Math.max(950, freq * 2.2), now + 0.42);
    filter.Q.setValueAtTime(2.4, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.15, now + 0.045);
    gain.gain.setValueAtTime(0.14, now + 0.24);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.48);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    lfo.start(now);
    osc.stop(now + 0.5);
    lfo.stop(now + 0.5);
  }

  /** Woody resonant marimba bar with bright mallet transient */
  public playMarimbaNote(freq: number, startOffset = 0): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime + startOffset;

    // Warm hollow fundamental
    const fund = ctx.createOscillator();
    const fundGain = ctx.createGain();
    fund.type = 'sine';
    fund.frequency.setValueAtTime(freq, now);
    fundGain.gain.setValueAtTime(0.001, now);
    fundGain.gain.linearRampToValueAtTime(0.24, now + 0.006);
    fundGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.46);
    fund.connect(fundGain);
    fundGain.connect(ctx.destination);
    fund.start(now);
    fund.stop(now + 0.48);

    // Classic marimba 4x wooden overtone click
    const over = ctx.createOscillator();
    const overGain = ctx.createGain();
    over.type = 'triangle';
    over.frequency.setValueAtTime(freq * 4, now);
    overGain.gain.setValueAtTime(0.001, now);
    overGain.gain.linearRampToValueAtTime(0.075, now + 0.004);
    overGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.085);
    over.connect(overGain);
    overGain.connect(ctx.destination);
    over.start(now);
    over.stop(now + 0.1);
  }

  /** Playful toddler toy & sound-effect instruments for Zoo Band */
  public playToySound(
    kind: 'shaker' | 'bell' | 'whistle' | 'accordion' | 'boing' | 'harp'
  ): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    switch (kind) {
      case 'shaker':
        this.playFilteredNoise(ctx, now, 0.09, 0.18, 'bandpass', 5200, 1.5);
        this.playFilteredNoise(ctx, now + 0.095, 0.085, 0.14, 'bandpass', 5800, 1.5);
        break;
      case 'bell': {
        const partials: [number, number, number][] = [
          [1046.5, 0.16, 0.65],
          [2888, 0.065, 0.34],
          [4186, 0.03, 0.2],
        ];
        for (const [f, vol, dur] of partials) {
          this.playTone(f, 0, dur, vol, 'sine');
        }
        break;
      }
      case 'whistle': {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(1240, now + 0.22);
        osc.frequency.exponentialRampToValueAtTime(720, now + 0.44);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.16, now + 0.02);
        gain.gain.setValueAtTime(0.15, now + 0.34);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.46);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.48);
        break;
      }
      case 'accordion': {
        const chord = [392.0, 493.88, 587.33]; // G major cheerful squeeze
        for (const f of chord) {
          const osc = ctx.createOscillator();
          const filter = ctx.createBiquadFilter();
          const gain = ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(f, now);
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(1400, now);
          gain.gain.setValueAtTime(0.001, now);
          gain.gain.linearRampToValueAtTime(0.065, now + 0.06);
          gain.gain.setValueAtTime(0.06, now + 0.32);
          gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.5);
          osc.connect(filter);
          filter.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.52);
        }
        break;
      }
      case 'boing':
        this.playBoing();
        break;
      case 'harp': {
        const run = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1318.5];
        run.forEach((f, idx) => {
          this.playPianoNote(f, idx * 0.055);
        });
        break;
      }
    }
  }

  /** Joyful full-band celebration jam chord when tapping Dance Party! */
  public playBandFanfare(): void {
    this.playDrum('kick', 0.9);
    this.playDrum('crash', 0.7);
    this.playGuitarStrum([261.63, 329.63, 392.0, 523.25]);
    this.playTrumpetNote(523.25, 0.06);
    this.playTrumpetNote(659.25, 0.16);
    this.playTrumpetNote(783.99, 0.26);
    this.playTrumpetNote(1046.5, 0.36);
  }

  /** Soft bouncy soccer kick thump + cheerful whoosh */
  public playKick(): void {
    this.playTone(190, 0, 0.12, 0.2, 'sine', 95);
    this.playTone(340, 0.02, 0.14, 0.1, 'triangle', 540);
  }

  /** Joyful uplifting soccer goal fanfare chord */
  public playGoalCheer(): void {
    this.playTone(523.25, 0, 0.13, 0.16, 'triangle'); // C5
    this.playTone(659.25, 0.07, 0.15, 0.16, 'triangle'); // E5
    this.playTone(783.99, 0.14, 0.18, 0.17, 'sine'); // G5
    this.playTone(1046.5, 0.21, 0.34, 0.18, 'sine'); // C6
    this.playTone(1318.5, 0.25, 0.28, 0.08, 'triangle'); // E6 sparkle
  }

  /** Playful rubbery mushroom bumper boing */
  public playBoing(): void {
    this.playTone(230, 0, 0.14, 0.17, 'sine', 490);
    this.playTone(490, 0.09, 0.16, 0.14, 'triangle', 320);
    this.playTone(340, 0.18, 0.14, 0.1, 'sine', 440);
  }

  /** Sparkling golden chime when rolling through a star */
  public playStarCollect(step = 0): void {
    const base = 660 + Math.min(step, 5) * 90;
    this.playTone(base, 0, 0.14, 0.15, 'triangle');
    this.playTone(base * 1.5, 0.05, 0.18, 0.09, 'sine');
  }

  /** Playful sparkling arctic water splash + rising catch chime */
  public playWaterSplash(step = 0): void {
    const pentatonic = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
    const note = pentatonic[step % pentatonic.length];
    this.playTone(320, 0, 0.09, 0.13, 'sine', 640);
    this.playTone(note, 0.04, 0.18, 0.16, 'triangle');
    this.playTone(note * 1.5, 0.09, 0.16, 0.08, 'sine');
  }

  /** Playful, warm musical signature tailored to each zoo & aquarium animal */
  public playAnimalSound(animal: string): void {
    switch (animal) {
      case 'monkey':
        // Playful rising ooh-ooh-aah chatter
        this.playTone(460, 0, 0.09, 0.14, 'triangle', 640);
        this.playTone(540, 0.1, 0.09, 0.14, 'triangle', 740);
        this.playTone(680, 0.2, 0.14, 0.15, 'sine', 880);
        break;
      case 'toucan':
        // Bright tropical toucan chirp-trill
        this.playTone(760, 0, 0.09, 0.14, 'sine', 1120);
        this.playTone(980, 0.1, 0.14, 0.14, 'triangle', 780);
        break;
      case 'gorilla':
        this.playGorillaGiggle();
        break;
      case 'frog':
        // Bouncy friendly ribbit slide
        this.playTone(220, 0, 0.1, 0.16, 'triangle', 460);
        this.playTone(250, 0.13, 0.12, 0.15, 'sine', 520);
        break;
      case 'whale':
        // Gentle melodic underwater whale call
        this.playTone(220, 0, 0.26, 0.15, 'sine', 340);
        this.playTone(340, 0.22, 0.24, 0.12, 'sine', 260);
        break;
      case 'turtle':
      case 'clownfish':
        // Bubbly aquatic sparkle bloop
        this.playTone(480, 0, 0.1, 0.14, 'sine', 820);
        this.playTone(660, 0.09, 0.12, 0.12, 'sine', 1040);
        break;
      case 'octopus':
        // Squishy playful ascending plucks
        this.playTone(360, 0, 0.08, 0.13, 'triangle', 500);
        this.playTone(480, 0.08, 0.08, 0.13, 'triangle', 640);
        this.playTone(620, 0.16, 0.12, 0.13, 'sine', 780);
        break;
      case 'elephant':
        // Cheerful rising baby-elephant trumpet chime
        this.playTone(340, 0, 0.14, 0.16, 'triangle', 680);
        this.playTone(680, 0.12, 0.2, 0.14, 'sine', 840);
        break;
      case 'lion':
      case 'tiger':
        // Warm friendly playful low purr-bounce
        this.playTone(210, 0, 0.16, 0.16, 'triangle', 165);
        this.playTone(260, 0.12, 0.18, 0.14, 'sine', 220);
        break;
      case 'giraffe':
      case 'flamingo':
        // Graceful airy harp/flute notes
        this.playTone(587.33, 0, 0.12, 0.13, 'sine');
        this.playTone(783.99, 0.09, 0.12, 0.13, 'sine');
        this.playTone(987.77, 0.18, 0.2, 0.13, 'triangle');
        break;
      case 'zebra':
        // Jaunty clip-clop woodblock trot
        this.playTone(420, 0, 0.06, 0.14, 'triangle', 340);
        this.playTone(520, 0.08, 0.06, 0.14, 'triangle', 420);
        this.playTone(640, 0.16, 0.1, 0.13, 'sine');
        break;
      case 'panda':
        // Soft bamboo flute fifth
        this.playTone(440, 0, 0.15, 0.13, 'sine');
        this.playTone(659.25, 0.12, 0.22, 0.14, 'sine');
        break;
      case 'hippo':
        // Cheerful deep bubbly splash bounce
        this.playTone(175, 0, 0.14, 0.16, 'sine', 260);
        this.playTone(240, 0.12, 0.14, 0.14, 'triangle', 320);
        break;
      // Snowy Arctic friends
      case 'penguin':
        // Cheerful quick waddle-chirp honk-honk!
        this.playTone(540, 0, 0.08, 0.15, 'triangle', 680);
        this.playTone(620, 0.1, 0.1, 0.15, 'triangle', 480);
        break;
      case 'polarbear':
        // Warm cozy low bear hum-hug
        this.playTone(185, 0, 0.18, 0.16, 'sine', 235);
        this.playTone(235, 0.15, 0.2, 0.14, 'triangle', 175);
        break;
      case 'seal':
        // Bouncy playful arf-arf-arf!
        this.playTone(360, 0, 0.08, 0.15, 'triangle', 520);
        this.playTone(400, 0.11, 0.08, 0.15, 'triangle', 580);
        this.playTone(440, 0.22, 0.11, 0.14, 'sine', 640);
        break;
      case 'puffin':
        // Bright seaside bird whistle-trill
        this.playTone(720, 0, 0.09, 0.13, 'sine', 960);
        this.playTone(860, 0.09, 0.13, 0.14, 'triangle', 1140);
        break;
      // Sunny Farm friends
      case 'cow':
        // Friendly warm musical moo slide
        this.playTone(195, 0, 0.24, 0.16, 'triangle', 250);
        this.playTone(250, 0.2, 0.24, 0.14, 'sine', 180);
        break;
      case 'pig':
        // Silly snorty double oink-oink!
        this.playTone(290, 0, 0.08, 0.15, 'triangle', 390);
        this.playTone(320, 0.11, 0.09, 0.15, 'triangle', 440);
        break;
      case 'duck':
        // Bright bouncy quack-quack!
        this.playTone(580, 0, 0.08, 0.15, 'triangle', 420);
        this.playTone(620, 0.11, 0.09, 0.15, 'triangle', 440);
        break;
      case 'sheep':
        // Gentle melodic baa-baa vibrato
        this.playTone(390, 0, 0.14, 0.14, 'sine', 450);
        this.playTone(440, 0.12, 0.18, 0.14, 'triangle', 370);
        break;
      default:
        this.playPop();
    }
  }

  /** Playful 3-chomp munch-munch-munch sound when feeding Whit or zoo friends */
  public playMunch(): void {
    [0, 0.11, 0.22].forEach((offset, idx) => {
      const f = 260 + idx * 45;
      this.playTone(f, offset, 0.08, 0.16, 'triangle', f * 1.45);
      this.playTone(f * 0.7, offset + 0.02, 0.06, 0.09, 'sine', f * 0.5);
    });
  }

  /** Warm joyful heart-sparkle chime when an animal eats its favorite treat */
  public playYumSparkle(): void {
    this.playTone(587.33, 0, 0.13, 0.14, 'sine'); // D5
    this.playTone(783.99, 0.08, 0.14, 0.14, 'triangle'); // G5
    this.playTone(1046.5, 0.17, 0.24, 0.15, 'sine'); // C6
  }

  /** Playful rubber-stamp boop + sparkle chime when placing a coloring sticker */
  public playStamp(): void {
    this.playTone(300, 0, 0.07, 0.16, 'sine', 520);
    this.playTone(783.99, 0.04, 0.14, 0.14, 'triangle');
    this.playTone(1174.66, 0.09, 0.18, 0.09, 'sine');
  }

  /** Glittering fairy-harp ascending arpeggio for the Magic Wand in Zoo Coloring */
  public playMagicWand(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((freq, idx) => {
      this.playTone(freq, idx * 0.045, 0.2, 0.12, 'sine');
      this.playTone(freq * 1.5, idx * 0.045 + 0.015, 0.14, 0.05, 'triangle');
    });
  }

  /** Celebratory xylophone fanfare when a puzzle is solved */
  public playWin(): void {
    const notes = [
      { f: 523.25, t: 0.0, d: 0.16 }, // C5
      { f: 659.25, t: 0.1, d: 0.16 }, // E5
      { f: 783.99, t: 0.2, d: 0.18 }, // G5
      { f: 1046.5, t: 0.32, d: 0.45 }, // C6
      { f: 783.99, t: 0.32, d: 0.35 }, // G5 harmony
      { f: 1318.5, t: 0.46, d: 0.45 }, // E6 sparkle
    ];
    notes.forEach(({ f, t, d }) => {
      this.playTone(f, t, d, 0.15, 'triangle');
      this.playTone(f * 2, t, d * 0.7, 0.04, 'sine');
    });
  }

  /** Soft, sleepy music-box lullaby chime when Whit's Calm Timer gently finishes */
  public playBedtimeLullaby(): void {
    const notes = [
      { f: 659.25, t: 0.0, d: 0.42 }, // E5
      { f: 587.33, t: 0.34, d: 0.42 }, // D5
      { f: 523.25, t: 0.68, d: 0.52 }, // C5
      { f: 392.0, t: 1.08, d: 0.68 }, // G4
      { f: 523.25, t: 1.48, d: 0.9 }, // C5 warm rest
    ];
    notes.forEach(({ f, t, d }) => {
      this.playTone(f, t, d, 0.09, 'sine');
      this.playTone(f * 2, t, d * 0.6, 0.025, 'triangle');
    });
  }

  /**
   * Picks the warmest, most natural-sounding excited kid / English voice available
   * if the Web Speech API fallback is ever needed for an unrecorded phrase.
   */
  private pickBestFallbackVoice(): SpeechSynthesisVoice | null {
    try {
      const synth = window.speechSynthesis;
      if (!synth || typeof synth.getVoices !== 'function') return null;
      const voices = synth.getVoices();
      if (!voices || voices.length === 0) return null;

      const enVoices = voices.filter((v) => v.lang && v.lang.toLowerCase().startsWith('en'));
      const pool = enVoices.length > 0 ? enVoices : voices;

      const scoreVoice = (v: SpeechSynthesisVoice): number => {
        const name = (v.name || '').toLowerCase();
        const lang = (v.lang || '').toLowerCase();
        let score = 0;
        if (lang === 'en-us' || lang === 'en_us') score += 20;
        if (name.includes('natural') || name.includes('neural')) score += 60;
        if (name.includes('ava') || name.includes('emma') || name.includes('aria') || name.includes('jenny')) score += 45;
        if (name.includes('enhanced') || name.includes('premium')) score += 35;
        if (name.includes('samantha') || name.includes('karen') || name.includes('google us english')) score += 30;
        if (name.includes('espeak') || name.includes('compact') || name.includes('fred') || name.includes('albert') || name.includes('bells') || name.includes('zarvox')) {
          score -= 100;
        }
        return score;
      };

      let best = pool[0];
      let bestScore = scoreVoice(best);
      for (let i = 1; i < pool.length; i++) {
        const sc = scoreVoice(pool[i]);
        if (sc > bestScore) {
          best = pool[i];
          bestScore = sc;
        }
      }
      return best;
    } catch {
      return null;
    }
  }

  private speakFallback(word: string, queue = false): void {
    try {
      const synth = window.speechSynthesis;
      if (!synth || typeof window.SpeechSynthesisUtterance !== 'function') {
        return;
      }
      if (!queue) {
        synth.cancel();
      }
      const utter = new window.SpeechSynthesisUtterance(word);
      const voice = this.pickBestFallbackVoice();
      if (voice) {
        utter.voice = voice;
        utter.lang = voice.lang;
      } else {
        utter.lang = 'en-US';
      }
      utter.rate = 0.96;
      utter.pitch = 1.0;
      utter.volume = 0.92;
      synth.speak(utter);
    } catch {
      // Ignore Web Speech API restrictions on unsupported browsers
    }
  }

  private scheduleVoiceClips(
    ctx: AudioCtx,
    clips: ScheduledClip[],
    buffers: Map<VoiceSpriteId, AudioBuffer>,
    token: number,
    queue = false,
    minGapSec = 0.14
  ): void {
    if (token !== this.speechToken || this.muted) return;

    const now = ctx.currentTime;
    // Prune already-finished voice nodes so memory never grows
    if (queue) {
      this.activeVoiceNodes = this.activeVoiceNodes.filter((n) => n.endTime > now);
    }

    let cursor = queue
      ? Math.max(now + 0.015, this.activeVoiceEndTime + minGapSec)
      : now + 0.01;
    const nodes: { source: AudioBufferSourceNode; gain: GainNode; endTime: number }[] = [];

    for (const item of clips) {
      const [spriteId, startSec, rawDur] = item.ref;
      const buf = buffers.get(spriteId);
      if (!buf) continue;

      const safeStart = Math.max(0, Math.min(startSec, Math.max(0, buf.duration - 0.02)));
      const safeDur = Math.max(0.04, Math.min(rawDur, buf.duration - safeStart));

      const source = ctx.createBufferSource();
      source.buffer = buf;

      const gain = ctx.createGain();
      const fadeIn = Math.min(0.008, safeDur * 0.12);
      const fadeOut = Math.min(0.02, safeDur * 0.12);

      gain.gain.setValueAtTime(0.0001, cursor);
      gain.gain.linearRampToValueAtTime(0.95, cursor + fadeIn);
      gain.gain.setValueAtTime(0.95, cursor + Math.max(fadeIn, safeDur - fadeOut));
      gain.gain.linearRampToValueAtTime(0.0001, cursor + safeDur);

      source.connect(gain);
      gain.connect(ctx.destination);

      source.start(cursor, safeStart, safeDur);
      const clipEnd = cursor + safeDur;
      nodes.push({ source, gain, endTime: clipEnd });

      cursor = clipEnd + item.gapAfter;
    }

    if (nodes.length > 0) {
      const finalEnd = nodes[nodes.length - 1].endTime;
      this.activeVoiceNodes = queue ? [...this.activeVoiceNodes, ...nodes] : nodes;
      this.activeVoiceEndTime = Math.max(this.activeVoiceEndTime, finalEnd);
    }
  }

  /**
   * Whit's playful ElevenLabs neural voice via bundled Web Audio sprites.
   * Pass `{ queue: true }` for celebration cheers and round transitions so Whit waits
   * cleanly for the active phrase to finish instead of cutting it off mid-word!
   */
  public speakWord(
    word: string,
    opts?: { queue?: boolean; minGapSec?: number }
  ): void {
    if (this.muted || Platform.OS !== 'web' || typeof window === 'undefined') {
      return;
    }

    const queue = Boolean(opts?.queue);
    const minGapSec = opts?.minGapSec ?? 0.14;
    const token = queue ? this.speechToken : ++this.speechToken;
    if (!queue) {
      this.stopActiveVoice();
      this.voiceChain = Promise.resolve();
    }

    const clips = resolveVoiceClips(word);
    const ctx = this.getContext();

    if (!clips || !ctx) {
      this.speakFallback(word, queue);
      return;
    }

    // Collect unique sprite IDs needed for this phrase
    const needed = new Set<VoiceSpriteId>();
    for (const c of clips) {
      needed.add(c.ref[0]);
    }

    // Fast path: if all needed sprites are already decoded and no earlier utterance
    // is still awaiting decode, schedule synchronously (0ms!)
    let allReady = true;
    for (const id of needed) {
      if (!this.spriteBuffers.has(id)) {
        allReady = false;
        break;
      }
    }

    if (allReady && (!queue || this.pendingVoiceDecodes === 0)) {
      this.scheduleVoiceClips(ctx, clips, this.spriteBuffers, token, queue, minGapSec);
      return;
    }

    // Async decode / serialized queue path: ensures queued celebration cheers always
    // wait for a still-decoding winning phrase to schedule first!
    this.pendingVoiceDecodes += 1;
    const decodeWork = Promise.all(
      Array.from(needed).map(async (id) => {
        const buf = await this.getSpriteBuffer(id, ctx);
        return [id, buf] as const;
      })
    );

    const prevChain = queue ? this.voiceChain : Promise.resolve();
    this.voiceChain = prevChain
      .catch(() => {})
      .then(async () => {
        try {
          const pairs = await decodeWork;
          if (token !== this.speechToken || this.muted) return;
          for (const [, buf] of pairs) {
            if (!buf) {
              this.speakFallback(word, queue);
              return;
            }
          }
          this.scheduleVoiceClips(ctx, clips, this.spriteBuffers, token, queue, minGapSec);
        } finally {
          this.pendingVoiceDecodes = Math.max(0, this.pendingVoiceDecodes - 1);
        }
      });
  }

  /**
   * Returns exact bundled clip durations (in ms) for each storybook phrase
   * so read-along word highlighting stays in lockstep with studio narration.
   */
  public getStoryPhraseDurationsMs(phrases: string[]): number[] {
    return phrases.map((p) => {
      const key = normalizeSpeechKey(p);
      const ref = key ? VOICE_CLIPS[key] : undefined;
      return ref ? Math.round(ref[2] * 1000) : Math.max(900, p.length * 55);
    });
  }

  /**
   * Plays an ordered sequence of pre-recorded ElevenLabs storybook clips seamlessly on
   * the Web Audio timeline (e.g., page opener + story sentence & prompt).
   * Returns the estimated playback duration in milliseconds for visual Read Aloud glow.
   */
  public speakStorySequence(
    phrases: string[],
    opts?: {
      queue?: boolean;
      gapSec?: number;
      minGapSec?: number;
      onStart?: () => void;
    }
  ): number {
    if (this.muted || Platform.OS !== 'web' || typeof window === 'undefined') {
      return 0;
    }

    const gapSec = opts?.gapSec ?? 0.045;
    const queue = Boolean(opts?.queue);
    const minGapSec = opts?.minGapSec ?? 0.14;
    const onStart = opts?.onStart;
    const clips: ScheduledClip[] = [];

    for (let i = 0; i < phrases.length; i++) {
      const key = normalizeSpeechKey(phrases[i]);
      if (!key) continue;
      const ref = VOICE_CLIPS[key];
      if (!ref) {
        // Fallback if any single phrase isn't in the sprite manifest
        onStart?.();
        this.speakWord(phrases.join(' '), { queue, minGapSec });
        return 2500;
      }
      clips.push({ ref, gapAfter: i === phrases.length - 1 ? 0 : gapSec });
    }

    if (clips.length === 0) return 0;

    const totalMs = Math.round(
      clips.reduce((sum, c) => sum + c.ref[2] + c.gapAfter, 0) * 1000
    );

    const token = queue ? this.speechToken : ++this.speechToken;
    if (!queue) {
      this.stopActiveVoice();
      this.voiceChain = Promise.resolve();
    }

    const ctx = this.getContext();
    if (!ctx) {
      onStart?.();
      this.speakFallback(phrases.join(' '), queue);
      return totalMs;
    }

    const needed = new Set<VoiceSpriteId>();
    for (const c of clips) {
      needed.add(c.ref[0]);
    }

    let allReady = true;
    for (const id of needed) {
      if (!this.spriteBuffers.has(id)) {
        allReady = false;
        break;
      }
    }

    if (allReady && (!queue || this.pendingVoiceDecodes === 0)) {
      onStart?.();
      this.scheduleVoiceClips(ctx, clips, this.spriteBuffers, token, queue, minGapSec);
      return totalMs;
    }

    this.pendingVoiceDecodes += 1;
    const decodeWork = Promise.all(
      Array.from(needed).map(async (id) => {
        const buf = await this.getSpriteBuffer(id, ctx);
        return [id, buf] as const;
      })
    );

    const prevChain = queue ? this.voiceChain : Promise.resolve();
    this.voiceChain = prevChain
      .catch(() => {})
      .then(async () => {
        try {
          const pairs = await decodeWork;
          if (token !== this.speechToken || this.muted) return;
          for (const [, buf] of pairs) {
            if (!buf) {
              onStart?.();
              this.speakFallback(phrases.join(' '), queue);
              return;
            }
          }
          onStart?.();
          this.scheduleVoiceClips(ctx, clips, this.spriteBuffers, token, queue, minGapSec);
        } finally {
          this.pendingVoiceDecodes = Math.max(0, this.pendingVoiceDecodes - 1);
        }
      });

    return totalMs;
  }
}

export const soundEngine = new SoundEngine();
