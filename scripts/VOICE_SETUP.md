# Whit's World — Studio Voice Sprite Guide (ElevenLabs & OpenAI)

`scripts/generate-voice-sprites.py` synthesizes all **442 spoken phrases** in Whit's World into 4 crisp `44.1kHz / 96kbps` MP3 Web Audio sprites (`public/audio/voice-{core,colors,numbers,letters}.mp3`) and updates `src/services/voiceManifest.ts`.

No extra Python packages are needed for ElevenLabs or OpenAI — only `python3` and `ffmpeg`.

---

## Option A: ElevenLabs (Recommended — Most Expressive Cartoon / Kid Voices)

All 442 clips total **~6,010 characters**, which fits inside ElevenLabs' Free tier (10,000 credits/mo) or $5 Starter plan.

```bash
# 1. Set your API key (or put ELEVENLABS_API_KEY=... inside .env.local)
export ELEVENLABS_API_KEY="sk_..."

# 2. Search ElevenLabs Voice Library for an excited kid / cartoon voice
python3 scripts/generate-voice-sprites.py --search-voices "excited kid"

# 3. Audition 8 signature Whit clips (~180 chars) before generating everything
python3 scripts/generate-voice-sprites.py --provider elevenlabs --voice <VOICE_ID> --preview
# Listen to scripts/voice-preview.mp3 (open scripts/voice-preview.mp3)

# 4. Generate all 442 clips at crisp 44.1kHz / 96kbps MP3!
python3 scripts/generate-voice-sprites.py --provider elevenlabs --voice <VOICE_ID>
```

**Model tips:**
- Default model is `eleven_v3` (most expressive — automatically adds `[excited]` / `[warmly]` acting cues on Whit's cheers!).
- Prefer ultra-consistent delivery? Pass `--model eleven_multilingual_v2` or `--stability 0.5` (`0.0` = Creative, `0.5` = Natural, `1.0` = Robust on `eleven_v3`).

---

## Option B: OpenAI `gpt-4o-mini-tts` (Steerable Acting Directions, ~$0.10 Total)

OpenAI's `gpt-4o-mini-tts` accepts explicit acting instructions (built right into the script) so Whit sounds warm, excited, and smiling.

```bash
# 1. Set your API key (or put OPENAI_API_KEY=... inside .env.local)
export OPENAI_API_KEY="sk-..."

# 2. See all 13 built-in voices
python3 scripts/generate-voice-sprites.py --provider openai --list-voices

# 3. Audition 8 signature clips first (try coral, marin, nova, or verse!)
python3 scripts/generate-voice-sprites.py --provider openai --voice coral --preview

# 4. Generate all 442 clips at crisp 44.1kHz / 96kbps MP3!
python3 scripts/generate-voice-sprites.py --provider openai --voice coral
```

---

## After Generating New Sprites

Rebuild and deploy:

```bash
npm run build:web
git add public/audio/voice-*.mp3 src/services/voiceManifest.ts
git commit -m "Upgrade Whit's voice sprites to expressive studio audio"
git push origin main
```

Vercel auto-deploys `main` and the PWA service worker automatically refreshes the audio cache on devices.
