import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Circle, Ellipse, Path, Polygon } from 'react-native-svg';
import { STORYBOOK_ASSETS } from '../assets/assetMap';
import { soundEngine } from '../services/sound';
import { COLORS } from '../theme';
import {
  AdventureSession,
  STORYBOOK_CATALOG,
  StoryBackdropKey,
  StorybookDefinition,
  StorybookId,
  StorybookMood,
} from '../utils/adventureBuilder';
import { AnimatedZooAnimal, getAnimalWeight } from './AnimatedZooAnimal';
import { StarIcon } from './JungleArt';
import { SnapBurst } from './SnapBurst';
import { StoryIcon } from './StorybookIcons';
import { TactileButton } from './TactileButton';
import { WhitMascot } from './WhitMascot';
import { ExhibitAnimalKind, ZooExhibitAnimalSvg } from './ZooExhibitAnimals';

const STORY_SERIF =
  Platform.OS === 'web'
    ? 'Georgia, "Iowan Old Style", "Palatino Linotype", serif'
    : undefined;

const WHIT_TAP_LINES = ['Hi friend!', 'Let’s play!', 'Whit the Gorilla!'];

export interface WordTimingEntry {
  wordIndex: number;
  startMs: number;
  endMs: number;
}

/**
 * Splits spoken storybook phrases into a character- & punctuation-weighted
 * read-along timeline aligned to exact bundled ElevenLabs clip durations.
 */
export function buildWordTimeline(
  phrases: string[],
  durationsMs: number[],
  gapMs = 45
): WordTimingEntry[] {
  const entries: WordTimingEntry[] = [];
  let cursorMs = 0;
  let globalWordIdx = 0;

  for (let pIdx = 0; pIdx < phrases.length; pIdx++) {
    const phrase = phrases[pIdx];
    const durMs = Math.max(250, durationsMs[pIdx] ?? 1200);
    const words = phrase.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      cursorMs += durMs + gapMs;
      continue;
    }

    const weights = words.map((w) => {
      const letters = w.replace(/[^a-zA-Z0-9]/g, '').length;
      const base = Math.max(2.2, letters * 0.95 + 1.1);
      const commaPause = /[,;:]$/.test(w) ? 2.4 : 0;
      const endPause = /[.!?]$/.test(w) ? 3.8 : 0;
      return base + commaPause + endPause;
    });
    const totalWeight = weights.reduce((a, b) => a + b, 0) || 1;

    // Tiny natural onset padding so highlight hits cleanly on first syllable
    const usableMs = Math.max(200, durMs - 60);
    let localCursor = cursorMs + 20;

    for (let i = 0; i < words.length; i++) {
      const sliceMs = (weights[i] / totalWeight) * usableMs;
      entries.push({
        wordIndex: globalWordIdx,
        startMs: localCursor,
        endMs: localCursor + sliceMs,
      });
      localCursor += sliceMs;
      globalWordIdx += 1;
    }

    cursorMs += durMs + gapMs;
  }

  return entries;
}

/** Warm flat-SVG smiling sun for daytime interactive pages */
const SmilingSunSvg: React.FC<{ size: number }> = React.memo(({ size }) => (
  <Svg width={size} height={size} viewBox="0 0 64 64">
    {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
      const rad = (deg * Math.PI) / 180;
      const x1 = 32 + Math.cos(rad) * 20;
      const y1 = 32 + Math.sin(rad) * 20;
      const x2 = 32 + Math.cos(rad) * 29;
      const y2 = 32 + Math.sin(rad) * 29;
      return (
        <Path
          key={deg}
          d={`M ${x1.toFixed(1)} ${y1.toFixed(1)} L ${x2.toFixed(1)} ${y2.toFixed(1)}`}
          stroke="#F7B831"
          strokeWidth="4.2"
          strokeLinecap="round"
        />
      );
    })}
    <Circle cx="32" cy="32" r="16" fill="#FFE066" stroke="#C88416" strokeWidth="2.4" />
    <Circle cx="26.5" cy="30" r="2" fill="#5A3916" />
    <Circle cx="37.5" cy="30" r="2" fill="#5A3916" />
    <Circle cx="23.5" cy="33.5" r="2.2" fill="#F8A186" opacity="0.7" />
    <Circle cx="40.5" cy="33.5" r="2.2" fill="#F8A186" opacity="0.7" />
    <Path
      d="M 27.5 35.5 Q 32 39.5 36.5 35.5"
      fill="none"
      stroke="#5A3916"
      strokeWidth="2.1"
      strokeLinecap="round"
    />
  </Svg>
));

/** Cozy crescent moon for Whit's Starlight Story bedtime mode */
const CrescentMoonSvg: React.FC<{ size: number }> = React.memo(({ size }) => (
  <Svg width={size} height={size} viewBox="0 0 60 60">
    <Circle cx="30" cy="30" r="26" fill="#FFEAA0" opacity="0.24" />
    <Path
      d="M 36 10 C 23 11 14 21 15 34 C 16 46 27 53 39 50 C 43 49 46 47 48 44 C 36 46 26 38 26 27 C 26 19 30 13 36 10 Z"
      fill="#FDE382"
      stroke="#C49328"
      strokeWidth="2.4"
      strokeLinejoin="round"
    />
    <Circle cx="25" cy="29" r="1.6" fill="#5A3E14" />
    <Path
      d="M 24 34 Q 27 36.5 30 34.5"
      fill="none"
      stroke="#5A3E14"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
  </Svg>
));

/** Soft puffy storybook cloud */
const FluffyCloudSvg: React.FC<{ width: number; height: number }> = React.memo(
  ({ width, height }) => (
    <Svg width={width} height={height} viewBox="0 0 80 46">
      <Path
        d="M 20 38 H 60 C 68 38 74 32 74 25 C 74 19 69 14 63 14 C 60 7 53 3 45 4 C 38 4 32 8 29 14 C 27 13 24 12 22 13 C 14 14 8 20 8 27 C 8 33 13 38 20 38 Z"
        fill="#FFFDF8"
        stroke="#C9B99B"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <Ellipse cx="34" cy="18" rx="10" ry="4" fill="#FFFFFF" opacity="0.85" />
    </Svg>
  )
);

/** Miniature storybook watercolor rainbow arch */
const MiniRainbowSvg: React.FC<{ width: number; height: number }> = React.memo(
  ({ width, height }) => (
    <Svg width={width} height={height} viewBox="0 0 84 48">
      <Path
        d="M 8 42 A 34 34 0 0 1 76 42"
        fill="none"
        stroke="#EE6B6E"
        strokeWidth="6.5"
        strokeLinecap="round"
      />
      <Path
        d="M 14 42 A 28 28 0 0 1 70 42"
        fill="none"
        stroke="#F6B64E"
        strokeWidth="6.2"
        strokeLinecap="round"
      />
      <Path
        d="M 20 42 A 22 22 0 0 1 64 42"
        fill="none"
        stroke="#6BC572"
        strokeWidth="6"
        strokeLinecap="round"
      />
      <Path
        d="M 26 42 A 16 16 0 0 1 58 42"
        fill="none"
        stroke="#57A9E6"
        strokeWidth="5.8"
        strokeLinecap="round"
      />
    </Svg>
  )
);

/** Flat twinkling 5-point golden star for Starlight pages */
const TwinkleStarSvg: React.FC<{ size: number }> = React.memo(({ size }) => (
  <Svg width={size} height={size} viewBox="0 0 36 36">
    <Polygon
      points="18,3 22,13 33,14 24.5,21 27,32 18,26.2 9,32 11.5,21 3,14 14,13"
      fill="#FFE26E"
      stroke="#C28A1A"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <Circle cx="16" cy="15" r="2.2" fill="#FFFDF2" opacity="0.8" />
  </Svg>
));

/** Iridescent soap/ocean bubble for Aquarium story pages */
const StoryBubbleSvg: React.FC<{ size: number }> = React.memo(({ size }) => (
  <Svg width={size} height={size} viewBox="0 0 40 40">
    <Circle
      cx="20"
      cy="20"
      r="16.5"
      fill="rgba(218, 248, 255, 0.56)"
      stroke="#64BFE0"
      strokeWidth="2.4"
    />
    <Ellipse
      cx="14"
      cy="13"
      rx="4.6"
      ry="2.6"
      fill="#FFFFFF"
      opacity="0.92"
      transform="rotate(-28 14 13)"
    />
    <Circle cx="26" cy="26" r="2" fill="#FFFFFF" opacity="0.7" />
  </Svg>
));

/** Cheerful painted wildflower for meadow/clearing pages */
const WildflowerSvg: React.FC<{ size: number }> = React.memo(({ size }) => (
  <Svg width={size} height={size} viewBox="0 0 44 44">
    <Path d="M 22 24 L 22 41" stroke="#4D8C42" strokeWidth="3.4" strokeLinecap="round" />
    <Ellipse cx="16" cy="34" rx="5.5" ry="2.8" fill="#6BB057" transform="rotate(-25 16 34)" />
    <Circle cx="22" cy="11" r="6" fill="#FF8AA8" stroke="#9E425D" strokeWidth="1.8" />
    <Circle cx="30" cy="17" r="6" fill="#FF8AA8" stroke="#9E425D" strokeWidth="1.8" />
    <Circle cx="27" cy="26" r="6" fill="#FF8AA8" stroke="#9E425D" strokeWidth="1.8" />
    <Circle cx="17" cy="26" r="6" fill="#FF8AA8" stroke="#9E425D" strokeWidth="1.8" />
    <Circle cx="14" cy="17" r="6" fill="#FF8AA8" stroke="#9E425D" strokeWidth="1.8" />
    <Circle cx="22" cy="19" r="5.4" fill="#FFE066" stroke="#B67B14" strokeWidth="1.8" />
  </Svg>
));

/** Gold embossed foil seal stamped onto finished books on the shelf */
const GoldBookSealSvg: React.FC<{ size: number }> = React.memo(({ size }) => (
  <Svg width={size} height={size} viewBox="0 0 48 48">
    <Path
      d="M 15 30 L 11 45 L 19 41 L 24 46 L 26 32 Z"
      fill="#D94B4B"
      stroke="#7E2323"
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <Path
      d="M 33 30 L 37 45 L 29 41 L 24 46 L 22 32 Z"
      fill="#C83D3D"
      stroke="#7E2323"
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <Circle cx="24" cy="20" r="15" fill="#F8CD4E" stroke="#996410" strokeWidth="2.4" />
    <Circle cx="24" cy="20" r="11.2" fill="#FFE584" stroke="#C58B1C" strokeWidth="1.4" />
    <Polygon
      points="24,11 26.6,16.5 32.6,17.2 28.1,21.2 29.3,27 24,24.1 18.7,27 19.9,21.2 15.4,17.2 21.4,16.5"
      fill="#FFF9DC"
      stroke="#A86E10"
      strokeWidth="1.3"
      strokeLinejoin="round"
    />
  </Svg>
));

export interface InteractiveStorySceneProps {
  backdropKey: StoryBackdropKey;
  friendAnimal: ExhibitAnimalKind;
  friendName: string;
  height: number;
  compact?: boolean;
  mood: StorybookMood;
  bookId: StorybookId;
  isPageDone: boolean;
  pageKey: string;
  whitBurstTick: number | null;
  onWhitBurst: () => void;
}

/**
 * Interactive "Touch the Page" Watercolor Storybook Illustration:
 * Every visual prop in the scene (sun/moon, cloud/rainbow, stars, bubbles, butterfly,
 * wildflower, Whit, and the zoo friend) comes alive with motion, sparkles & studio voice/SFX!
 */
export const InteractiveStoryScene: React.FC<InteractiveStorySceneProps> = ({
  backdropKey,
  friendAnimal,
  friendName,
  height,
  compact = false,
  mood,
  bookId,
  isPageDone,
  pageKey,
  whitBurstTick,
  onWhitBurst,
}) => {
  const [touchedOnce, setTouchedOnce] = useState(false);
  const [friendCelebrating, setFriendCelebrating] = useState(false);
  const [friendBurstTick, setFriendBurstTick] = useState<number | null>(null);
  const [skyBurstTick, setSkyBurstTick] = useState<number | null>(null);
  const [propBurstTick, setPropBurstTick] = useState<number | null>(null);

  const skyAnim = useRef(new Animated.Value(0)).current;
  const cloudAnim = useRef(new Animated.Value(0)).current;
  const propLeftAnim = useRef(new Animated.Value(0)).current;
  const propRightAnim = useRef(new Animated.Value(0)).current;
  const starTwinkle = useRef(new Animated.Value(0)).current;
  const whitTapIdxRef = useRef(0);
  const bubbleStepRef = useRef(0);
  const friendTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setTouchedOnce(false);
    setFriendCelebrating(false);
    setFriendBurstTick(null);
    setSkyBurstTick(null);
    setPropBurstTick(null);
    return () => {
      if (friendTimerRef.current) clearTimeout(friendTimerRef.current);
    };
  }, [pageKey]);

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(starTwinkle, {
          toValue: 1,
          duration: 1350,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(starTwinkle, {
          toValue: 0,
          duration: 1350,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [starTwinkle]);

  const pulseBounce = useCallback((anim: Animated.Value) => {
    anim.stopAnimation();
    anim.setValue(0);
    Animated.sequence([
      Animated.spring(anim, {
        toValue: 1,
        friction: 4,
        tension: 180,
        useNativeDriver: true,
      }),
      Animated.spring(anim, {
        toValue: 0,
        friction: 5,
        tension: 140,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const handleTapSkyPrimary = useCallback(() => {
    setTouchedOnce(true);
    setSkyBurstTick(Date.now());
    soundEngine.unlock();
    pulseBounce(skyAnim);
    if (mood === 'twilight') {
      soundEngine.playLullabyChime();
    } else {
      soundEngine.playSunChime();
      soundEngine.speakWord('Sunshine!');
    }
  }, [mood, pulseBounce, skyAnim]);

  const handleTapSkySecondary = useCallback(() => {
    setTouchedOnce(true);
    soundEngine.unlock();
    pulseBounce(cloudAnim);
    if (mood === 'twilight') {
      soundEngine.playNote(783.99);
      soundEngine.speakWord('Golden star!');
    } else if (bookId === 'rainbow-morning') {
      soundEngine.playSunChime();
      soundEngine.speakWord('Rainbow!');
    } else {
      soundEngine.playPop();
    }
  }, [bookId, cloudAnim, mood, pulseBounce]);

  const handleTapPropLeft = useCallback(() => {
    setTouchedOnce(true);
    setPropBurstTick(Date.now());
    soundEngine.unlock();
    pulseBounce(propLeftAnim);
    if (backdropKey === 'bgAquarium') {
      bubbleStepRef.current = (bubbleStepRef.current + 1) % 6;
      soundEngine.playBubblePop(bubbleStepRef.current);
    } else if (backdropKey === 'bgArctic') {
      soundEngine.playNote(880);
    } else {
      soundEngine.playSunChime();
      soundEngine.speakWord('Flower!');
    }
  }, [backdropKey, propLeftAnim, pulseBounce]);

  const handleTapPropRight = useCallback(() => {
    setTouchedOnce(true);
    soundEngine.unlock();
    pulseBounce(propRightAnim);
    if (backdropKey === 'bgAquarium') {
      bubbleStepRef.current = (bubbleStepRef.current + 1) % 6;
      soundEngine.playBubblePop(bubbleStepRef.current);
    } else if (backdropKey === 'bgArctic') {
      soundEngine.playNote(1046.5);
    } else if (mood === 'twilight') {
      soundEngine.playNote(659.25);
      soundEngine.speakWord('Star!');
    } else {
      soundEngine.playPop();
      soundEngine.speakWord('Butterfly!');
    }
  }, [backdropKey, mood, propRightAnim, pulseBounce]);

  const handleTapWhit = useCallback(() => {
    setTouchedOnce(true);
    onWhitBurst();
    soundEngine.unlock();
    soundEngine.playGorillaGiggle();
    const phrase = WHIT_TAP_LINES[whitTapIdxRef.current % WHIT_TAP_LINES.length];
    whitTapIdxRef.current += 1;
    soundEngine.speakWord(phrase);
  }, [onWhitBurst]);

  const handleTapFriend = useCallback(() => {
    setTouchedOnce(true);
    setFriendBurstTick(Date.now());
    setFriendCelebrating(true);
    if (friendTimerRef.current) clearTimeout(friendTimerRef.current);
    friendTimerRef.current = setTimeout(() => {
      setFriendCelebrating(false);
    }, 1150);
    soundEngine.unlock();
    soundEngine.playAnimalSound(friendAnimal);
    soundEngine.speakWord(friendName);
  }, [friendAnimal, friendName]);

  const isTwilight = mood === 'twilight';
  const whitSz = compact ? 92 : height < 230 ? 116 : 128;
  const friendSz = compact ? 74 : height < 230 ? 92 : 102;

  const skyRotate = skyAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', isTwilight ? '-16deg' : '45deg'],
  });
  const skyScale = skyAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.24],
  });
  const cloudScale = cloudAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.2],
  });
  const cloudLift = cloudAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -10],
  });
  const propLeftScale = propLeftAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.26],
  });
  const propRightLift = propRightAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -16],
  });
  const propRightRotate = propRightAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '-18deg'],
  });
  const twinkleScale = starTwinkle.interpolate({
    inputRange: [0, 1],
    outputRange: [0.88, 1.12],
  });
  const twinkleOpacity = starTwinkle.interpolate({
    inputRange: [0, 1],
    outputRange: [0.72, 1],
  });

  return (
    <View
      style={[
        styles.sceneFrameOuter,
        { height },
        isTwilight && styles.sceneFrameTwilight,
      ]}
    >
      <View style={styles.sceneFrameInner}>
        <Image
          source={STORYBOOK_ASSETS[backdropKey]}
          style={styles.fillImgAbs}
          resizeMode="cover"
        />
        <View
          style={isTwilight ? styles.sceneTwilightVeil : styles.sceneSoftWarmth}
          pointerEvents="none"
        />

        {/* Subtle warm lantern halo behind Whit & Friend on Starlight twilight pages */}
        {isTwilight && (
          <View style={styles.twilightLanternHalo} pointerEvents="none" />
        )}

        {/* INTERACTIVE SKY ELEMENT (Left: Smiling Sun OR Glowing Crescent Moon) */}
        <Pressable
          onPress={handleTapSkyPrimary}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={isTwilight ? 'Tap glowing moon' : 'Tap smiling sun'}
          style={styles.skyPrimaryTouch}
        >
          <Animated.View
            style={{
              transform: [{ scale: skyScale }, { rotate: skyRotate }],
            }}
          >
            {isTwilight ? (
              <CrescentMoonSvg size={compact ? 42 : 50} />
            ) : (
              <SmilingSunSvg size={compact ? 44 : 52} />
            )}
          </Animated.View>
          {skyBurstTick && (
            <View style={styles.miniBurstOverlay} pointerEvents="none">
              <SnapBurst key={skyBurstTick} size={compact ? 58 : 72} />
            </View>
          )}
        </Pressable>

        {/* INTERACTIVE SKY ELEMENT (Right: Twinkling Star OR Rainbow OR Fluffy Cloud) */}
        <Pressable
          onPress={handleTapSkySecondary}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={
            isTwilight
              ? 'Tap golden star'
              : bookId === 'rainbow-morning'
              ? 'Tap rainbow'
              : 'Tap cloud'
          }
          style={styles.skySecondaryTouch}
        >
          <Animated.View
            style={{
              opacity: isTwilight ? twinkleOpacity : 1,
              transform: [
                { translateY: cloudLift },
                { scale: isTwilight ? twinkleScale : cloudScale },
              ],
            }}
          >
            {isTwilight ? (
              <View style={styles.starCluster}>
                <TwinkleStarSvg size={compact ? 24 : 28} />
                <View style={{ marginTop: 10, marginLeft: -2 }}>
                  <TwinkleStarSvg size={compact ? 16 : 19} />
                </View>
              </View>
            ) : bookId === 'rainbow-morning' ? (
              <MiniRainbowSvg width={compact ? 58 : 68} height={compact ? 34 : 40} />
            ) : (
              <FluffyCloudSvg width={compact ? 56 : 68} height={compact ? 32 : 38} />
            )}
          </Animated.View>
        </Pressable>

        {/* INTERACTIVE FOREGROUND PROP LEFT (Flower / Bubble / Snowflake) */}
        <Pressable
          onPress={handleTapPropLeft}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={
            backdropKey === 'bgAquarium'
              ? 'Pop bubble'
              : backdropKey === 'bgArctic'
              ? 'Tap snowflake'
              : 'Tap wildflower'
          }
          style={styles.propLeftTouch}
        >
          <Animated.View style={{ transform: [{ scale: propLeftScale }] }}>
            {backdropKey === 'bgAquarium' ? (
              <StoryBubbleSvg size={compact ? 30 : 34} />
            ) : backdropKey === 'bgArctic' ? (
              <StoryIcon name="snowflake" size={compact ? 26 : 30} />
            ) : (
              <WildflowerSvg size={compact ? 32 : 38} />
            )}
          </Animated.View>
          {propBurstTick && (
            <View style={styles.miniBurstOverlay} pointerEvents="none">
              <SnapBurst key={propBurstTick} size={50} />
            </View>
          )}
        </Pressable>

        {/* INTERACTIVE FOREGROUND PROP RIGHT (Butterfly / Star / Bubble / Snowflake) */}
        <Pressable
          onPress={handleTapPropRight}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={
            backdropKey === 'bgAquarium'
              ? 'Pop ocean bubble'
              : backdropKey === 'bgArctic'
              ? 'Tap sparkly snowflake'
              : isTwilight
              ? 'Tap twinkling star'
              : 'Tap butterfly'
          }
          style={styles.propRightTouch}
        >
          <Animated.View
            style={{
              transform: [
                { translateY: propRightLift },
                { rotate: propRightRotate },
              ],
            }}
          >
            {backdropKey === 'bgAquarium' ? (
              <StoryBubbleSvg size={compact ? 26 : 30} />
            ) : backdropKey === 'bgArctic' ? (
              <StoryIcon name="snowflake" size={compact ? 24 : 28} />
            ) : isTwilight ? (
              <TwinkleStarSvg size={compact ? 22 : 26} />
            ) : (
              <StoryIcon name="butterfly" size={compact ? 28 : 34} />
            )}
          </Animated.View>
        </Pressable>

        {/* Sunlit characters standing inside the watercolor habitat */}
        <View style={styles.sceneActorsRow}>
          <View style={styles.sceneActorWrap}>
            <View style={styles.actorShadow} pointerEvents="none" />
            <WhitMascot
              mood={isPageDone ? 'cheer' : 'wave'}
              size={whitSz}
              interactive
              onPress={handleTapWhit}
            />
            {whitBurstTick && (
              <View style={styles.burstOverlay} pointerEvents="none">
                <SnapBurst key={whitBurstTick} size={whitSz} />
              </View>
            )}
          </View>

          <Pressable
            onPress={handleTapFriend}
            accessibilityRole="button"
            accessibilityLabel={`Tap ${friendName}`}
            style={styles.sceneActorWrap}
          >
            <View style={styles.actorShadow} pointerEvents="none" />
            <AnimatedZooAnimal
              state={friendCelebrating ? 'celebrate' : 'idle'}
              size={friendSz}
              seed={friendName.length + 2}
              weight={getAnimalWeight(friendAnimal)}
              silentTap
            >
              <ZooExhibitAnimalSvg animal={friendAnimal} size={friendSz} />
            </AnimatedZooAnimal>
            {friendBurstTick && (
              <View style={styles.burstOverlay} pointerEvents="none">
                <SnapBurst key={friendBurstTick} size={friendSz + 12} />
              </View>
            )}
          </Pressable>
        </View>

        {/* Gentle one-time discovery whisper until the toddler taps any picture element */}
        {!touchedOnce && (
          <View style={styles.tapHintBadge} pointerEvents="none">
            <StoryIcon name="sparkle" size={11} color="#8A5714" />
            <Text style={styles.tapHintText}>Tap the picture!</Text>
          </View>
        )}
      </View>
    </View>
  );
};

export interface ReadAlongProseProps {
  mainLine: string;
  subLine: string;
  isNarrating: boolean;
  /** Which lines are being narrated right now: both (unfinished/finale) or sub only (doneLine) */
  highlightMode: 'both' | 'sub' | null;
  activeWordIndex: number | null;
  compact?: boolean;
  onPress: () => void;
}

/**
 * Picture-book serif prose with an illuminated Drop Cap and warm golden
 * word-by-word Read-Along highlighting synced to studio ElevenLabs audio!
 */
export const ReadAlongProse: React.FC<ReadAlongProseProps> = ({
  mainLine,
  subLine,
  isNarrating,
  highlightMode,
  activeWordIndex,
  compact = false,
  onPress,
}) => {
  const mainWords = useMemo(
    () => mainLine.trim().split(/\s+/).filter(Boolean),
    [mainLine]
  );
  const subWords = useMemo(
    () => subLine.trim().split(/\s+/).filter(Boolean),
    [subLine]
  );

  const highlightActive = isNarrating && activeWordIndex !== null && highlightMode !== null;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Tap story words to hear page read aloud"
      style={[
        styles.storyCopyBox,
        compact && styles.storyCopyBoxCompact,
        isNarrating && styles.storyCopyBoxNarrating,
      ]}
    >
      <Text
        style={[
          styles.storyLeadText,
          compact && styles.storyLeadTextCompact,
        ]}
      >
        {mainWords.map((word, idx) => {
          const isCurrent =
            highlightActive && highlightMode === 'both' && activeWordIndex === idx;
          const isFuture =
            highlightActive &&
            highlightMode === 'both' &&
            activeWordIndex !== null &&
            idx > activeWordIndex;
          const trailSpace = idx < mainWords.length - 1 ? ' ' : '';

          if (idx === 0) {
            const firstChar = word.charAt(0);
            const restFirst = word.slice(1);
            return (
              <Text key={`m-${idx}`}>
                <Text
                  style={[
                    isCurrent && styles.wordHighlightPill,
                    isFuture && styles.wordUnread,
                  ]}
                >
                  <Text
                    style={[
                      styles.inlineDropCap,
                      compact && styles.inlineDropCapCompact,
                      isCurrent && styles.dropCapActive,
                    ]}
                  >
                    {firstChar}
                  </Text>
                  {restFirst}
                </Text>
                {trailSpace}
              </Text>
            );
          }

          return (
            <Text key={`m-${idx}`}>
              <Text
                style={[
                  isCurrent && styles.wordHighlightPill,
                  isFuture && styles.wordUnread,
                ]}
              >
                {word}
              </Text>
              {trailSpace}
            </Text>
          );
        })}
      </Text>

      <Text
        style={[
          styles.storyPromptText,
          compact && styles.storyPromptTextCompact,
        ]}
      >
        {subWords.map((word, idx) => {
          const globalIdx =
            highlightMode === 'both' ? mainWords.length + idx : idx;
          const isCurrent =
            highlightActive && activeWordIndex === globalIdx;
          const isFuture =
            highlightActive &&
            activeWordIndex !== null &&
            globalIdx > activeWordIndex;
          const trailSpace = idx < subWords.length - 1 ? ' ' : '';

          return (
            <Text key={`s-${idx}`}>
              <Text
                style={[
                  isCurrent && styles.wordHighlightPromptPill,
                  isFuture && styles.wordPromptUnread,
                ]}
              >
                {word}
              </Text>
              {trailSpace}
            </Text>
          );
        })}
      </Text>
    </Pressable>
  );
};

export interface StorybookBookshelfProps {
  bookReadCounts: Partial<Record<StorybookId, number>>;
  activeAdventure: AdventureSession | null;
  isTablet: boolean;
  isTabletLandscape: boolean;
  onSelectBook: (bookId: StorybookId) => void;
  onSurpriseMe: () => void;
}

/**
 * Whit's Cozy Wooden Nursery Bookshelf:
 * 6 curated, replayable hardcover picture books (including Whit's Starlight Story bedtime book!)
 * with Gold "Read It!" foil seals persisted across sessions.
 */
export const StorybookBookshelf: React.FC<StorybookBookshelfProps> = ({
  bookReadCounts,
  activeAdventure,
  isTablet,
  isTabletLandscape,
  onSelectBook,
  onSurpriseMe,
}) => {
  const columns = isTablet ? 3 : 2;
  const rows: StorybookDefinition[][] = [];
  for (let i = 0; i < STORYBOOK_CATALOG.length; i += columns) {
    rows.push(STORYBOOK_CATALOG.slice(i, i + columns));
  }

  const readUniqueCount = STORYBOOK_CATALOG.filter(
    (b) => (bookReadCounts[b.id] ?? 0) > 0
  ).length;

  const inProgressBookId =
    activeAdventure &&
    !activeAdventure.bonusClaimed &&
    activeAdventure.completedStops.length > 0 &&
    activeAdventure.currentIndex < activeAdventure.stops.length
      ? activeAdventure.bookId
      : null;

  return (
    <ScrollView
      style={styles.shelfScroll}
      contentContainerStyle={[
        styles.shelfScrollContent,
        isTablet && styles.shelfScrollContentTablet,
      ]}
      showsVerticalScrollIndicator={false}
    >
      {/* Warm Library Welcome Banner */}
      <View
        style={[
          styles.shelfHeroCard,
          isTablet && styles.shelfHeroCardTablet,
        ]}
      >
        <View style={styles.shelfHeroLeft}>
          <WhitMascot
            mood="wave"
            size={isTablet ? 74 : 58}
            interactive
            onPress={() => {
              soundEngine.unlock();
              soundEngine.playGorillaGiggle();
              soundEngine.speakWord('Hi friend!');
            }}
          />
          <View style={styles.shelfHeroCopy}>
            <Text
              style={[
                styles.shelfHeroHeading,
                isTablet && { fontSize: 22 },
              ]}
            >
              Pick a Storybook!
            </Text>
            <Text style={styles.shelfHeroSub}>
              {readUniqueCount === 0
                ? 'Tap any book to hear Whit’s story & play!'
                : readUniqueCount === STORYBOOK_CATALOG.length
                ? 'All 6 Gold Seals earned! Read a favorite again!'
                : `${readUniqueCount} of ${STORYBOOK_CATALOG.length} Gold Seals collected!`}
            </Text>
          </View>
        </View>

        <TactileButton
          onPress={onSurpriseMe}
          accessibilityLabel="Pick a surprise shuffled storybook"
        >
          <View style={styles.surpriseBtn}>
            <StoryIcon name="sparkle" size={16} color={COLORS.woodDark} />
            <Text style={styles.surpriseBtnText}>Surprise!</Text>
          </View>
        </TactileButton>
      </View>

      {/* Carved Oak Nursery Shelves holding the 6 hardcover books */}
      <View style={styles.shelvesStack}>
        {rows.map((rowBooks, rIdx) => (
          <View key={`shelf-row-${rIdx}`} style={styles.shelfRowGroup}>
            <View
              style={[
                styles.booksRow,
                isTablet && { gap: isTabletLandscape ? 22 : 16 },
              ]}
            >
              {rowBooks.map((book) => {
                const reads = bookReadCounts[book.id] ?? 0;
                const isBedtime = book.mood === 'twilight';
                const isResumable = inProgressBookId === book.id;
                const cardH = isTabletLandscape ? 204 : isTablet ? 222 : 186;

                return (
                  <TactileButton
                    key={book.id}
                    onPress={() => onSelectBook(book.id)}
                    accessibilityLabel={`Read ${book.title}${
                      isBedtime ? ', cozy bedtime story' : ''
                    }${reads > 0 ? `, read ${reads} times` : ''}`}
                    style={{ flex: 1 }}
                  >
                    <View style={[styles.shelfBookOuter, { height: cardH }]}>
                      {/* Cream stacked paper pages lip on right edge */}
                      <View style={styles.shelfPageEdge} pointerEvents="none" />

                      {/* Hardcover book body */}
                      <View
                        style={[
                          styles.shelfBookBody,
                          { borderColor: book.spineDark },
                        ]}
                      >
                        {/* Colored Cloth Spine with 3 Gold Bands */}
                        <View
                          style={[
                            styles.shelfBookSpine,
                            {
                              backgroundColor: book.spineColor,
                              borderRightColor: book.spineDark,
                            },
                          ]}
                          pointerEvents="none"
                        >
                          <View
                            style={[
                              styles.miniSpineBand,
                              { backgroundColor: book.accentColor },
                            ]}
                          />
                          <View
                            style={[
                              styles.miniSpineBand,
                              { backgroundColor: book.accentColor },
                            ]}
                          />
                          <View
                            style={[
                              styles.miniSpineBand,
                              { backgroundColor: book.accentColor },
                            ]}
                          />
                        </View>

                        {/* Illustrated Front Cover Face */}
                        <View style={styles.shelfBookFront}>
                          <Image
                            source={STORYBOOK_ASSETS[book.backdropKey]}
                            style={styles.fillImgAbs}
                            resizeMode="cover"
                          />
                          <View
                            style={
                              isBedtime
                                ? styles.shelfCoverTwilightVeil
                                : styles.shelfCoverWarmVeil
                            }
                            pointerEvents="none"
                          />
                          <View
                            style={[
                              styles.shelfGoldBorder,
                              { borderColor: book.accentColor },
                            ]}
                            pointerEvents="none"
                          />

                          {/* Starlight Bedtime Moon & Stars Decoration */}
                          {isBedtime && (
                            <View style={styles.shelfMoonCorner} pointerEvents="none">
                              <CrescentMoonSvg size={26} />
                            </View>
                          )}

                          {/* Gold "Read It!" Seal for finished books */}
                          {reads > 0 && (
                            <View style={styles.shelfSealCorner} pointerEvents="none">
                              <GoldBookSealSvg size={isTablet ? 40 : 34} />
                              {reads > 1 && (
                                <View style={styles.sealCountBadge}>
                                  <Text style={styles.sealCountText}>×{reads}</Text>
                                </View>
                              )}
                            </View>
                          )}

                          {/* Resume bookmark if currently reading this book */}
                          {isResumable && (
                            <View style={styles.resumeTag}>
                              <StarIcon size={11} filled />
                              <Text style={styles.resumeTagText}>Resume</Text>
                            </View>
                          )}

                          {/* Title Cartouche */}
                          <View
                            style={[
                              styles.shelfTitlePlaque,
                              isBedtime && styles.shelfTitlePlaqueTwilight,
                            ]}
                          >
                            <Text
                              style={[
                                styles.shelfBookTitle,
                                isBedtime && styles.shelfBookTitleTwilight,
                                isTablet && { fontSize: 15.5 },
                              ]}
                              numberOfLines={2}
                            >
                              {book.title}
                            </Text>
                          </View>

                          {/* Featured Zoo Friend + Tagline */}
                          <View style={styles.shelfCoverFooter}>
                            <View style={styles.shelfFriendWrap}>
                              <ZooExhibitAnimalSvg
                                animal={book.featuredAnimal}
                                size={isTablet ? 64 : 52}
                              />
                            </View>
                            <View
                              style={[
                                styles.shelfTagPill,
                                {
                                  backgroundColor: isBedtime
                                    ? 'rgba(34, 42, 92, 0.9)'
                                    : 'rgba(255, 250, 236, 0.94)',
                                  borderColor: book.accentColor,
                                },
                              ]}
                            >
                              {isBedtime && (
                                <StoryIcon name="moon" size={11} color="#FCE17E" />
                              )}
                              <Text
                                style={[
                                  styles.shelfTagText,
                                  isBedtime && { color: '#FFF6D1' },
                                ]}
                                numberOfLines={1}
                              >
                                {book.tagline}
                              </Text>
                            </View>
                          </View>
                        </View>
                      </View>
                    </View>
                  </TactileButton>
                );
              })}
            </View>

            {/* Carved Oak Wooden Shelf Plank under each row of books */}
            <View style={styles.woodShelfPlank} pointerEvents="none">
              <View style={styles.woodShelfHighlight} />
              <View style={styles.woodShelfLip} />
            </View>
          </View>
        ))}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  fillImgAbs: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
  },

  // --- Interactive Illustrated Scene ---
  sceneFrameOuter: {
    width: '100%',
    borderRadius: 20,
    padding: 4,
    backgroundColor: '#E8D5B0',
    borderWidth: 2,
    borderColor: '#C9AE7E',
    shadowColor: '#5C3D20',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.14,
    shadowRadius: 8,
    elevation: 3,
  },
  sceneFrameTwilight: {
    backgroundColor: '#3C4682',
    borderColor: '#E5BE5C',
  },
  sceneFrameInner: {
    flex: 1,
    borderRadius: 15,
    overflow: 'hidden',
    position: 'relative',
    justifyContent: 'flex-end',
  },
  sceneSoftWarmth: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(255, 248, 226, 0.12)',
  },
  sceneTwilightVeil: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(20, 26, 70, 0.42)',
  },
  twilightLanternHalo: {
    position: 'absolute',
    bottom: -18,
    alignSelf: 'center',
    width: 240,
    height: 120,
    borderRadius: 90,
    backgroundColor: 'rgba(255, 224, 130, 0.24)',
  },
  skyPrimaryTouch: {
    position: 'absolute',
    top: 6,
    left: 8,
    zIndex: 12,
    padding: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skySecondaryTouch: {
    position: 'absolute',
    top: 8,
    right: 10,
    zIndex: 12,
    padding: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  starCluster: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  propLeftTouch: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    zIndex: 12,
    padding: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  propRightTouch: {
    position: 'absolute',
    bottom: 14,
    right: 10,
    zIndex: 12,
    padding: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniBurstOverlay: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 25,
  },
  sceneActorsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 10,
    paddingBottom: 8,
    paddingHorizontal: 14,
    zIndex: 8,
  },
  sceneActorWrap: {
    alignItems: 'center',
    justifyContent: 'flex-end',
    position: 'relative',
  },
  actorShadow: {
    position: 'absolute',
    bottom: 2,
    width: '68%',
    height: 12,
    borderRadius: 10,
    backgroundColor: 'rgba(58, 38, 16, 0.22)',
  },
  burstOverlay: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 24,
  },
  tapHintBadge: {
    position: 'absolute',
    top: 10,
    alignSelf: 'center',
    zIndex: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255, 250, 232, 0.92)',
    borderRadius: 12,
    borderWidth: 1.4,
    borderColor: '#D9B15F',
    paddingHorizontal: 9,
    paddingVertical: 3.5,
  },
  tapHintText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#6E4514',
  },

  // --- Read-Along Highlighted Prose ---
  storyCopyBox: {
    width: '100%',
    gap: 5,
    paddingVertical: 7,
    paddingHorizontal: 10,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  storyCopyBoxCompact: {
    gap: 3,
    paddingVertical: 5,
    paddingHorizontal: 8,
  },
  storyCopyBoxNarrating: {
    backgroundColor: 'rgba(255, 243, 200, 0.52)',
    borderColor: 'rgba(220, 168, 60, 0.55)',
  },
  storyLeadText: {
    fontFamily: STORY_SERIF,
    fontSize: 18,
    lineHeight: 26,
    fontWeight: '600',
    color: '#462C14',
  },
  storyLeadTextCompact: {
    fontSize: 15.5,
    lineHeight: 22.5,
  },
  inlineDropCap: {
    fontFamily: STORY_SERIF,
    fontSize: 28,
    lineHeight: 28,
    fontWeight: '900',
    color: '#B56B17',
  },
  inlineDropCapCompact: {
    fontSize: 24,
    lineHeight: 24,
  },
  dropCapActive: {
    color: '#7A3D04',
  },
  storyPromptText: {
    fontFamily: STORY_SERIF,
    fontSize: 15.5,
    lineHeight: 22,
    fontWeight: '700',
    fontStyle: 'italic',
    color: '#34693D',
  },
  storyPromptTextCompact: {
    fontSize: 14,
    lineHeight: 19.5,
  },
  wordHighlightPill: {
    backgroundColor: '#FFE17D',
    color: '#3D1E05',
    fontWeight: '800',
    borderRadius: 6,
  },
  wordHighlightPromptPill: {
    backgroundColor: '#FFE17D',
    color: '#234D2A',
    fontWeight: '900',
    borderRadius: 6,
  },
  wordUnread: {
    color: 'rgba(70, 44, 20, 0.56)',
  },
  wordPromptUnread: {
    color: 'rgba(52, 105, 61, 0.58)',
  },

  // --- Cozy Wooden Nursery Bookshelf ---
  shelfScroll: {
    flex: 1,
    width: '100%',
  },
  shelfScrollContent: {
    flexGrow: 1,
    paddingHorizontal: 14,
    paddingTop: 4,
    paddingBottom: 24,
    gap: 14,
  },
  shelfScrollContentTablet: {
    paddingHorizontal: 28,
    paddingTop: 8,
    gap: 18,
  },
  shelfHeroCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    backgroundColor: 'rgba(255, 249, 234, 0.94)',
    borderRadius: 24,
    borderWidth: 3,
    borderColor: '#C59A5E',
    borderBottomWidth: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    shadowColor: '#4A3118',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.16,
    shadowRadius: 10,
    elevation: 4,
  },
  shelfHeroCardTablet: {
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 28,
  },
  shelfHeroLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  shelfHeroCopy: {
    flex: 1,
    gap: 2,
  },
  shelfHeroHeading: {
    fontFamily: STORY_SERIF,
    fontSize: 18,
    fontWeight: '900',
    color: COLORS.woodDark,
  },
  shelfHeroSub: {
    fontSize: 12,
    fontWeight: '700',
    color: '#7A5936',
  },
  surpriseBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#F7CE52',
    borderRadius: 18,
    borderWidth: 2.5,
    borderColor: COLORS.woodDark,
    borderBottomWidth: 5,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  surpriseBtnText: {
    fontSize: 13,
    fontWeight: '900',
    color: COLORS.woodDark,
  },
  shelvesStack: {
    gap: 18,
  },
  shelfRowGroup: {
    width: '100%',
  },
  booksRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 12,
    paddingHorizontal: 4,
    zIndex: 4,
  },
  woodShelfPlank: {
    marginTop: -6,
    height: 18,
    borderRadius: 8,
    backgroundColor: '#B87A40',
    borderWidth: 2.5,
    borderColor: COLORS.woodDark,
    overflow: 'hidden',
    shadowColor: '#3A220D',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.28,
    shadowRadius: 6,
    elevation: 5,
  },
  woodShelfHighlight: {
    height: 5,
    backgroundColor: '#D69A5D',
  },
  woodShelfLip: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 5,
    backgroundColor: '#8B5424',
  },
  shelfBookOuter: {
    width: '100%',
    position: 'relative',
    paddingRight: 5,
  },
  shelfPageEdge: {
    position: 'absolute',
    top: 5,
    bottom: 5,
    right: 0,
    width: 9,
    borderTopRightRadius: 8,
    borderBottomRightRadius: 8,
    backgroundColor: '#F6EBD0',
    borderWidth: 1.5,
    borderColor: '#AE9062',
  },
  shelfBookBody: {
    flex: 1,
    flexDirection: 'row',
    borderRadius: 14,
    borderWidth: 2.5,
    overflow: 'hidden',
    backgroundColor: '#FFF7E4',
    shadowColor: '#3A2310',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.24,
    shadowRadius: 8,
    elevation: 6,
  },
  shelfBookSpine: {
    width: 15,
    borderRightWidth: 2,
    justifyContent: 'space-evenly',
    alignItems: 'center',
    paddingVertical: 14,
  },
  miniSpineBand: {
    width: '100%',
    height: 3.5,
    opacity: 0.85,
  },
  shelfBookFront: {
    flex: 1,
    position: 'relative',
    justifyContent: 'space-between',
    padding: 8,
  },
  shelfCoverWarmVeil: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(255, 248, 228, 0.14)',
  },
  shelfCoverTwilightVeil: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(22, 28, 76, 0.48)',
  },
  shelfGoldBorder: {
    position: 'absolute',
    top: 5,
    right: 5,
    bottom: 5,
    left: 5,
    borderRadius: 9,
    borderWidth: 1.5,
    opacity: 0.72,
  },
  shelfMoonCorner: {
    position: 'absolute',
    top: 56,
    right: 10,
    zIndex: 6,
  },
  shelfSealCorner: {
    position: 'absolute',
    bottom: 32,
    right: 6,
    zIndex: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sealCountBadge: {
    position: 'absolute',
    bottom: -2,
    right: -3,
    backgroundColor: '#9E2B2B',
    borderRadius: 8,
    borderWidth: 1.2,
    borderColor: '#FFE58C',
    paddingHorizontal: 4,
    paddingVertical: 0.5,
  },
  sealCountText: {
    fontSize: 9,
    fontWeight: '900',
    color: '#FFFDF5',
  },
  resumeTag: {
    position: 'absolute',
    top: 4,
    left: 6,
    zIndex: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#FFE894',
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: '#996410',
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  resumeTagText: {
    fontSize: 9.5,
    fontWeight: '900',
    color: '#5C3404',
  },
  shelfTitlePlaque: {
    backgroundColor: 'rgba(255, 250, 236, 0.92)',
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: 'rgba(182, 138, 66, 0.62)',
    paddingVertical: 5,
    paddingHorizontal: 7,
    alignItems: 'center',
    zIndex: 5,
  },
  shelfTitlePlaqueTwilight: {
    backgroundColor: 'rgba(28, 35, 82, 0.88)',
    borderColor: 'rgba(248, 217, 114, 0.75)',
  },
  shelfBookTitle: {
    fontFamily: STORY_SERIF,
    fontSize: 13.5,
    fontWeight: '900',
    color: '#462C14',
    textAlign: 'center',
  },
  shelfBookTitleTwilight: {
    color: '#FFF6D4',
  },
  shelfCoverFooter: {
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 3,
    zIndex: 5,
  },
  shelfFriendWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  shelfTagPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: 10,
    borderWidth: 1.5,
    paddingHorizontal: 8,
    paddingVertical: 2.5,
  },
  shelfTagText: {
    fontSize: 10.5,
    fontWeight: '900',
    color: '#5A3A1A',
  },
});
