import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Circle, Defs, Ellipse, Path, RadialGradient, Stop } from 'react-native-svg';
import { STORYBOOK_ASSETS } from '../assets/assetMap';
import {
  AnimatedZooAnimal,
  getAnimalWeight,
} from '../components/AnimatedZooAnimal';
import { WhitMascot } from '../components/WhitMascot';
import { StoryIcon } from '../components/StorybookIcons';
import {
  CrownIcon,
  FullscreenIcon,
  JungleBushCoverSvg,
  LockIcon,
  SoundIcon,
  StarIcon,
  WoodenSignpostSvg,
} from '../components/JungleArt';
import { PicnicTreatSvg } from '../components/PicnicTreats';
import { MiniStarJarIcon } from '../components/StarJarModal';
import { TactileButton } from '../components/TactileButton';
import { ZooAnimalSvg } from '../components/ZooAnimalsArt';
import { ZooExhibitAnimalSvg } from '../components/ZooExhibitAnimals';
import { useApp } from '../context/AppContext';
import { useResponsive } from '../hooks/useResponsive';
import { soundEngine } from '../services/sound';
import {
  CategoryFilter,
  COLORS,
  GAME_CATEGORIES,
  GameId,
  GAMES,
  UNLOCK_PRICE_DISPLAY,
} from '../theme';

/** Lightweight ambient firefly/sunlit sparkle drifting gently upward in the upper sky */
const SkyFirefly: React.FC<{
  leftPct: number;
  startTop: number;
  size: number;
  duration: number;
  delay: number;
  drift: number;
}> = ({ leftPct, startTop, size, duration, delay, drift }) => {
  const prog = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(prog, {
          toValue: 1,
          duration,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(prog, {
          toValue: 0,
          duration: 0,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [prog, duration, delay]);

  const translateY = prog.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -78],
  });
  const translateX = prog.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0, drift, -drift * 0.6],
  });
  const opacity = prog.interpolate({
    inputRange: [0, 0.22, 0.72, 1],
    outputRange: [0, 0.85, 0.75, 0],
  });
  const scale = prog.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0.65, 1.15, 0.7],
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: `${leftPct}%`,
        top: startTop,
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: '#FFF7C2',
        opacity,
        transform: [{ translateX }, { translateY }, { scale }],
      }}
    />
  );
};

/** Storybook watercolor-palette butterfly fluttering softly across the upper canopy */
const CanopyButterfly: React.FC<{
  top: number;
  color: string;
  accent: string;
  duration: number;
  delay: number;
  reverse?: boolean;
}> = ({ top, color, accent, duration, delay, reverse = false }) => {
  const glide = useRef(new Animated.Value(0)).current;
  const flap = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const glideLoop = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(glide, {
          toValue: 1,
          duration,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(glide, {
          toValue: 0,
          duration: 0,
          useNativeDriver: true,
        }),
      ])
    );

    const flapLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(flap, {
          toValue: 1,
          duration: 210,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(flap, {
          toValue: 0,
          duration: 210,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );

    glideLoop.start();
    flapLoop.start();
    return () => {
      glideLoop.stop();
      flapLoop.stop();
    };
  }, [glide, flap, duration, delay]);

  const translateX = glide.interpolate({
    inputRange: [0, 1],
    outputRange: reverse ? [360, -48] : [-48, 360],
  });
  const translateY = glide.interpolate({
    inputRange: [0, 0.25, 0.5, 0.75, 1],
    outputRange: [0, -18, 8, -14, 4],
  });
  const opacity = glide.interpolate({
    inputRange: [0, 0.08, 0.9, 1],
    outputRange: [0, 0.92, 0.92, 0],
  });
  const wingScaleX = flap.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0.55],
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        top,
        left: 0,
        opacity,
        transform: [
          { translateX },
          { translateY },
          { rotate: reverse ? '-12deg' : '12deg' },
          { scaleX: wingScaleX },
        ],
      }}
    >
      <Svg width={26} height={22} viewBox="0 0 36 30">
        <Ellipse cx="11" cy="12" rx="9" ry="7" fill={color} stroke="#5A3F2B" strokeWidth="1.6" />
        <Ellipse cx="25" cy="12" rx="9" ry="7" fill={color} stroke="#5A3F2B" strokeWidth="1.6" />
        <Ellipse cx="13" cy="20" rx="6" ry="5" fill={accent} stroke="#5A3F2B" strokeWidth="1.4" />
        <Ellipse cx="23" cy="20" rx="6" ry="5" fill={accent} stroke="#5A3F2B" strokeWidth="1.4" />
        <Ellipse cx="18" cy="15" rx="2.1" ry="8" fill="#5A3F2B" />
      </Svg>
    </Animated.View>
  );
};

/** Gentle ambient layer for the Home Screen: sunlit fireflies, butterflies, and swaying canopy leaves */
const HomeAmbientLayer: React.FC = () => {
  const leafSway = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(leafSway, {
          toValue: 1,
          duration: 2800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(leafSway, {
          toValue: -1,
          duration: 2800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [leafSway]);

  const leftLeafRot = leafSway.interpolate({
    inputRange: [-1, 1],
    outputRange: ['-3.5deg', '3.5deg'],
  });
  const rightLeafRot = leafSway.interpolate({
    inputRange: [-1, 1],
    outputRange: ['3deg', '-3deg'],
  });

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {/* Subtle gently swaying corner jungle fronds */}
      <Animated.View
        style={{
          position: 'absolute',
          top: -6,
          left: -12,
          opacity: 0.72,
          transform: [{ rotate: leftLeafRot }],
        }}
      >
        <Svg width={94} height={74} viewBox="0 0 94 74">
          <Path
            d="M 4 8 Q 48 4 78 36 Q 42 46 4 8 Z"
            fill="#6FA85A"
            stroke="#4A3525"
            strokeWidth="2.2"
          />
          <Path
            d="M 2 24 Q 34 26 52 56 Q 22 58 2 24 Z"
            fill="#88BC6A"
            stroke="#4A3525"
            strokeWidth="2"
          />
        </Svg>
      </Animated.View>

      <Animated.View
        style={{
          position: 'absolute',
          top: -6,
          right: -12,
          opacity: 0.72,
          transform: [{ rotate: rightLeafRot }],
        }}
      >
        <Svg width={94} height={74} viewBox="0 0 94 74">
          <Path
            d="M 90 8 Q 46 4 16 36 Q 52 46 90 8 Z"
            fill="#6FA85A"
            stroke="#4A3525"
            strokeWidth="2.2"
          />
          <Path
            d="M 92 24 Q 60 26 42 56 Q 72 58 92 24 Z"
            fill="#88BC6A"
            stroke="#4A3525"
            strokeWidth="2"
          />
        </Svg>
      </Animated.View>

      {/* Soft sunlit sparkles / fireflies floating slowly upward in the sky */}
      <SkyFirefly leftPct={16} startTop={150} size={8} duration={4200} delay={0} drift={12} />
      <SkyFirefly leftPct={34} startTop={195} size={6} duration={4800} delay={900} drift={-10} />
      <SkyFirefly leftPct={66} startTop={175} size={9} duration={4500} delay={400} drift={14} />
      <SkyFirefly leftPct={82} startTop={142} size={7} duration={5100} delay={1400} drift={-12} />
      <SkyFirefly leftPct={48} startTop={130} size={6} duration={4400} delay={2000} drift={8} />

      {/* 2 gentle storybook butterflies fluttering across the upper canopy */}
      <CanopyButterfly
        top={74}
        color="#F8D459"
        accent="#F29E56"
        duration={11500}
        delay={200}
      />
      <CanopyButterfly
        top={118}
        color="#F29CB8"
        accent="#FAD9E4"
        duration={13800}
        delay={4200}
        reverse
      />
    </View>
  );
};

/** Playful spring entrance for the carved "Whit's World" wooden sign */
const AnimatedSignpost: React.FC<{ width: number; height: number; fontSize?: number }> = ({
  width,
  height,
  fontSize,
}) => {
  const enterScale = useRef(new Animated.Value(0.76)).current;
  const enterY = useRef(new Animated.Value(12)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(enterScale, {
        toValue: 1,
        friction: 4.8,
        tension: 140,
        useNativeDriver: true,
      }),
      Animated.spring(enterY, {
        toValue: 0,
        friction: 5.5,
        tension: 130,
        useNativeDriver: true,
      }),
    ]).start();
  }, [enterScale, enterY]);

  return (
    <Animated.View
      style={[
        styles.signpostWrap,
        { transform: [{ translateY: enterY }, { scale: enterScale }] },
      ]}
    >
      <WoodenSignpostSvg width={width} height={height} />
      <View style={styles.signTitleOverlay} pointerEvents="none">
        <Text style={[styles.appTitle, fontSize ? { fontSize } : null]}>
          Whit’s World
        </Text>
      </View>
    </Animated.View>
  );
};

const GameCardPreview: React.FC<{ id: GameId; scale?: number }> = ({
  id,
  scale = 1,
}) => {
  const s = (n: number) => Math.round(n * scale);
  switch (id) {
    case 'shape-sorter':
      return (
        <View style={styles.previewRow}>
          <AnimatedZooAnimal size={s(54)} seed={1} weight={getAnimalWeight('toucan')}>
            <ZooExhibitAnimalSvg animal="toucan" size={s(54)} />
          </AnimatedZooAnimal>
          <View style={{ marginTop: s(2) }}>
            <AnimatedZooAnimal size={s(58)} seed={2} weight={getAnimalWeight('monkey')}>
              <ZooExhibitAnimalSvg animal="monkey" size={s(58)} />
            </AnimatedZooAnimal>
          </View>
        </View>
      );
    case 'jungle-jigsaw': {
      const qSize = s(34);
      return (
        <View style={styles.jigsawFrameMini}>
          <View style={{ gap: 2 }}>
            <View style={{ flexDirection: 'row', gap: 2 }}>
              <View style={[styles.jigsawMiniPiece, { width: qSize, height: qSize }]}>
                <ZooAnimalSvg animal="giraffe" size={qSize} quadrant={0} />
              </View>
              <View style={[styles.jigsawMiniPiece, { width: qSize, height: qSize }]}>
                <ZooAnimalSvg animal="giraffe" size={qSize} quadrant={1} />
              </View>
            </View>
            <View style={{ flexDirection: 'row', gap: 2 }}>
              <View style={[styles.jigsawMiniPiece, { width: qSize, height: qSize }]}>
                <ZooAnimalSvg animal="giraffe" size={qSize} quadrant={2} />
              </View>
              <View style={[styles.jigsawMiniPiece, { width: qSize, height: qSize }]}>
                <ZooAnimalSvg animal="giraffe" size={qSize} quadrant={3} />
              </View>
            </View>
          </View>
        </View>
      );
    }
    case 'bubble-pop':
      return (
        <View style={styles.previewRow}>
          <View
            style={[
              styles.miniBubble,
              { width: s(54), height: s(54), borderRadius: s(27) },
            ]}
          >
            <AnimatedZooAnimal size={s(40)} seed={3} weight="heavy">
              <ZooExhibitAnimalSvg animal="whale" size={s(40)} />
            </AnimatedZooAnimal>
          </View>
          <View
            style={[
              styles.miniBubble,
              {
                width: s(46),
                height: s(46),
                borderRadius: s(23),
                marginTop: s(16),
              },
            ]}
          >
            <AnimatedZooAnimal size={s(34)} seed={4} weight="light">
              <ZooExhibitAnimalSvg animal="clownfish" size={s(34)} />
            </AnimatedZooAnimal>
          </View>
        </View>
      );
    case 'ball-pass': {
      const ballSz = s(40);
      return (
        <View style={[styles.previewRow, { alignItems: 'flex-end', gap: 6 }]}>
          <AnimatedZooAnimal size={s(54)} seed={5} weight={getAnimalWeight('lion')}>
            <ZooExhibitAnimalSvg animal="lion" size={s(54)} />
          </AnimatedZooAnimal>
          <View style={{ alignItems: 'center' }}>
            <View
              style={{
                width: ballSz,
                height: ballSz,
                borderRadius: ballSz / 2,
                overflow: 'hidden',
              }}
            >
              <Image
                source={STORYBOOK_ASSETS.jungleBall}
                style={{ width: ballSz, height: ballSz }}
                resizeMode="cover"
              />
            </View>
            <View
              style={{
                width: Math.round(ballSz * 0.72),
                height: 6,
                borderRadius: 4,
                backgroundColor: 'rgba(60, 88, 48, 0.24)',
                marginTop: -3,
              }}
            />
          </View>
        </View>
      );
    }
    case 'animal-peekaboo':
      return (
        <View style={styles.previewRow}>
          <View style={styles.miniBushWrap}>
            <JungleBushCoverSvg size={s(52)} />
          </View>
          <View
            style={[
              styles.miniZooCard,
              {
                width: s(52),
                height: s(56),
                transform: [{ rotate: '6deg' }],
              },
            ]}
          >
            <AnimatedZooAnimal size={s(48)} seed={6} weight="medium">
              <ZooAnimalSvg animal="zebra" size={s(48)} />
            </AnimatedZooAnimal>
          </View>
        </View>
      );
    case 'size-sorter':
      return (
        <View style={[styles.previewRow, { alignItems: 'flex-end' }]}>
          <AnimatedZooAnimal size={s(30)} seed={7} weight="light">
            <ZooAnimalSvg animal="frog" size={s(30)} withBackdrop={false} />
          </AnimatedZooAnimal>
          <AnimatedZooAnimal size={s(44)} seed={8} weight="medium">
            <ZooAnimalSvg animal="monkey" size={s(44)} withBackdrop={false} />
          </AnimatedZooAnimal>
          <AnimatedZooAnimal size={s(58)} seed={9} weight="heavy">
            <ZooAnimalSvg animal="elephant" size={s(58)} withBackdrop={false} />
          </AnimatedZooAnimal>
        </View>
      );
    case 'baby-match':
      return (
        <View style={[styles.previewRow, { alignItems: 'flex-end' }]}>
          <AnimatedZooAnimal size={s(60)} seed={10} weight="heavy">
            <ZooExhibitAnimalSvg animal="elephant" size={s(60)} />
          </AnimatedZooAnimal>
          <View style={{ marginHorizontal: -s(8), marginBottom: s(26) }}>
            <Svg width={s(24)} height={s(24)} viewBox="0 0 40 40">
              <Path
                d="M 20 35 C 18 33 5 24 5 14 C 5 8.5 9.5 5 14.5 5 C 17.5 5 19.3 6.8 20 8.5 C 20.7 6.8 22.5 5 25.5 5 C 30.5 5 35 8.5 35 14 C 35 24 22 33 20 35 Z"
                fill="#FF5C8D"
                stroke="#9E1E4A"
                strokeWidth="3"
              />
            </Svg>
          </View>
          <AnimatedZooAnimal size={s(38)} seed={11} weight="light">
            <ZooExhibitAnimalSvg animal="elephant" size={s(38)} />
          </AnimatedZooAnimal>
        </View>
      );
    case 'zoo-band':
      return (
        <View style={[styles.previewRow, { alignItems: 'flex-end', gap: s(4) }]}>
          <AnimatedZooAnimal size={s(46)} seed={18} weight="light">
            <ZooExhibitAnimalSvg animal="monkey" size={s(46)} />
          </AnimatedZooAnimal>
          <Svg width={s(52)} height={s(48)} viewBox="0 0 54 50">
            {/* Storybook Red Drum */}
            <Path
              d="M 5 26 L 5 41 C 5 44.5 11.5 47 19.5 47 C 27.5 47 34 44.5 34 41 L 34 26 Z"
              fill="#EA6B60"
              stroke="#4A3525"
              strokeWidth="2.6"
              strokeLinejoin="round"
            />
            <Path
              d="M 7 32 L 13 42 L 19.5 32 L 26 42 L 32 32"
              fill="none"
              stroke="#FFF4D1"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <Ellipse cx="19.5" cy="26" rx="14.5" ry="4.8" fill="#FFF7E2" stroke="#4A3525" strokeWidth="2.5" />
            {/* Golden Trumpet peeking behind */}
            <Path
              d="M 24 16 L 40 16 L 49 8 L 49 24 L 40 16"
              fill="#FFD24C"
              stroke="#4A3525"
              strokeWidth="2.4"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            {/* Floating Music Note */}
            <Path
              d="M 15 16 L 15 5 L 25 3 L 25 14"
              stroke="#4CA4E3"
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
            <Circle cx="12.5" cy="16.5" r="2.8" fill="#4CA4E3" />
            <Circle cx="22.5" cy="14.5" r="2.8" fill="#4CA4E3" />
          </Svg>
        </View>
      );
    case 'jungle-music':
      return (
        <View style={styles.previewStack}>
          <View style={{ marginBottom: -s(4), zIndex: 2 }}>
            <AnimatedZooAnimal size={s(44)} seed={12} weight="light">
              <ZooExhibitAnimalSvg animal="monkey" size={s(44)} />
            </AnimatedZooAnimal>
          </View>
          <View style={styles.miniXyloRow}>
            {[
              { c: '#F25C5C', h: s(34) },
              { c: '#FF9240', h: s(30) },
              { c: '#FFD952', h: s(26) },
              { c: '#4CC969', h: s(22) },
              { c: '#45B8FF', h: s(18) },
            ].map((b, i) => (
              <View
                key={i}
                style={[
                  styles.miniXyloBar,
                  {
                    width: s(14),
                    height: b.h,
                    backgroundColor: b.c,
                  },
                ]}
              />
            ))}
          </View>
        </View>
      );
    case 'arctic-catch':
      return (
        <View style={[styles.previewRow, { alignItems: 'flex-end', gap: 4 }]}>
          <View style={{ alignItems: 'center' }}>
            <View style={{ marginBottom: -s(6), zIndex: 2 }}>
              <AnimatedZooAnimal size={s(52)} seed={13} weight="medium">
                <ZooExhibitAnimalSvg animal="penguin" size={s(52)} />
              </AnimatedZooAnimal>
            </View>
            <Svg width={s(66)} height={s(18)} viewBox="0 0 66 18">
              <Path
                d="M 4 8 Q 33 2 62 8 L 57 15 Q 33 18 9 15 Z"
                fill="#E8F8FD"
                stroke="#4A3525"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
            </Svg>
          </View>
          <View style={{ marginBottom: s(18) }}>
            <Svg width={s(38)} height={s(38)} viewBox="0 0 54 54">
              <Path
                d="M 14 27 L 5 18 Q 8 27 5 36 Z"
                fill="#EE8B6B"
                stroke="#4A3525"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
              <Path
                d="M 13 27 C 16 14 36 12 47 25 C 49 27 49 28 47 30 C 36 42 16 40 13 27 Z"
                fill="#6AC4DF"
                stroke="#4A3525"
                strokeWidth="2.4"
                strokeLinejoin="round"
              />
              <Circle cx="38" cy="25" r="2.6" fill="#4A3525" />
              <Circle cx="39" cy="24" r="0.9" fill="#FFFFFF" />
            </Svg>
          </View>
        </View>
      );
    case 'jungle-picnic':
      return (
        <View style={[styles.previewRow, { alignItems: 'flex-end', gap: 3 }]}>
          <View style={{ marginBottom: s(6) }}>
            <PicnicTreatSvg treat="banana" size={s(30)} />
          </View>
          <AnimatedZooAnimal size={s(54)} seed={14} weight="heavy">
            <ZooExhibitAnimalSvg animal="gorilla" size={s(54)} />
          </AnimatedZooAnimal>
          <View style={{ marginBottom: s(6) }}>
            <PicnicTreatSvg treat="cupcake" size={s(28)} />
          </View>
        </View>
      );
    case 'zoo-coloring':
      return (
        <View style={[styles.previewRow, { alignItems: 'center', gap: 4 }]}>
          <Svg width={s(54)} height={s(50)} viewBox="0 0 64 58">
            <Path
              d="M 32 6 C 49 6 60 16 60 30 C 60 44 48 52 34 52 C 26 52 24 46 28 42 C 31 39 27 35 22 38 C 12 43 4 37 4 27 C 4 14 16 6 32 6 Z"
              fill="#F6E2B8"
              stroke="#4A3525"
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            <Circle cx="18" cy="24" r="5" fill="#E85A50" stroke="#4A3525" strokeWidth="1.5" />
            <Circle cx="28" cy="15" r="5" fill="#FAD44A" stroke="#4A3525" strokeWidth="1.5" />
            <Circle cx="42" cy="16" r="5" fill="#5BB55E" stroke="#4A3525" strokeWidth="1.5" />
            <Circle cx="49" cy="28" r="5" fill="#4DAAD8" stroke="#4A3525" strokeWidth="1.5" />
            <Circle cx="42" cy="40" r="4.8" fill="#F082A8" stroke="#4A3525" strokeWidth="1.5" />
            <Circle cx="16" cy="34" r="4" fill="#FFFDF7" stroke="#4A3525" strokeWidth="1.8" />
          </Svg>
          <AnimatedZooAnimal size={s(46)} seed={15} weight="medium">
            <ZooExhibitAnimalSvg animal="lion" size={s(46)} />
          </AnimatedZooAnimal>
        </View>
      );
    case 'color-match':
      return (
        <View style={[styles.previewRow, { alignItems: 'center', gap: 5 }]}>
          {[
            { bg: '#E51A1A', b: '#A60F0F' },
            { bg: '#FFE01B', b: '#B89400' },
            { bg: '#1FA838', b: '#126E22' },
            { bg: '#1578E8', b: '#0C4F9E' },
          ].map((dot, i) => (
            <View
              key={i}
              style={{
                width: s(22),
                height: s(28),
                borderRadius: s(11),
                backgroundColor: dot.bg,
                borderWidth: 2.2,
                borderColor: dot.b,
                marginTop: i % 2 === 0 ? -4 : 6,
              }}
            />
          ))}
        </View>
      );
    case 'number-count':
      return (
        <View style={[styles.previewRow, { alignItems: 'center', gap: 4 }]}>
          {[
            { n: '1', bg: '#FFE4E1', b: '#C94A42', t: '#A6322B' },
            { n: '2', bg: '#FFF3CC', b: '#BA8516', t: '#8C6009' },
            { n: '3', bg: '#DEF4FF', b: '#2D7DA8', t: '#1F6085' },
          ].map((item) => (
            <View
              key={item.n}
              style={{
                width: s(30),
                height: s(38),
                borderRadius: s(9),
                backgroundColor: item.bg,
                borderWidth: 2.4,
                borderColor: item.b,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text style={{ fontSize: s(20), fontWeight: '900', color: item.t }}>
                {item.n}
              </Text>
            </View>
          ))}
        </View>
      );
    case 'letter-safari':
      return (
        <View style={[styles.previewRow, { alignItems: 'center', gap: 4 }]}>
          {[
            { ch: 'A', bg: '#FFE5E2', b: '#C94A42', t: '#A6322B' },
            { ch: 'B', bg: '#E1F7DE', b: '#38823D', t: '#28642C' },
            { ch: 'C', bg: '#EFE5FF', b: '#6C47A6', t: '#523285' },
          ].map((item) => (
            <View
              key={item.ch}
              style={{
                width: s(30),
                height: s(38),
                borderRadius: s(9),
                backgroundColor: item.bg,
                borderWidth: 2.4,
                borderColor: item.b,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text style={{ fontSize: s(19), fontWeight: '900', color: item.t }}>
                {item.ch}
              </Text>
            </View>
          ))}
        </View>
      );
    case 'color-line-match':
      return (
        <View style={[styles.previewRow, { alignItems: 'center', gap: 2 }]}>
          <View
            style={{
              paddingHorizontal: s(6),
              paddingVertical: s(4),
              borderRadius: s(8),
              backgroundColor: '#FFFFFF',
              borderWidth: 2,
              borderColor: '#E51A1A',
            }}
          >
            <Text style={{ fontSize: s(12), fontWeight: '900', color: '#E51A1A' }}>
              RED
            </Text>
          </View>
          <Svg width={s(30)} height={s(24)} viewBox="0 0 36 28">
            <Path
              d="M 4 14 C 14 4, 22 24, 32 14"
              fill="none"
              stroke="#E51A1A"
              strokeWidth="4.5"
              strokeLinecap="round"
            />
            <Circle cx="4" cy="14" r="3.5" fill="#E51A1A" />
            <Circle cx="32" cy="14" r="3.5" fill="#E51A1A" />
          </Svg>
          <Svg width={s(34)} height={s(34)} viewBox="0 0 100 100">
            <Path
              d="M 50 28 C 34 22 18 36 20 56 C 22 76 38 88 50 84 C 62 88 78 76 80 56 C 82 36 66 22 50 28 Z"
              fill="#E51A1A"
              stroke="#4A3525"
              strokeWidth="5"
            />
            <Path d="M 52 22 Q 66 12 72 22 Q 62 30 52 22 Z" fill="#1FA838" stroke="#4A3525" strokeWidth="4" />
          </Svg>
        </View>
      );
    case 'number-line-match':
      return (
        <View style={[styles.previewRow, { alignItems: 'center', gap: 2 }]}>
          <View
            style={{
              width: s(28),
              height: s(32),
              borderRadius: s(8),
              backgroundColor: '#EEF9FF',
              borderWidth: 2,
              borderColor: '#2A7CA8',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text style={{ fontSize: s(18), fontWeight: '900', color: '#1D6E9C' }}>
              2
            </Text>
          </View>
          <Svg width={s(26)} height={s(24)} viewBox="0 0 32 28">
            <Path
              d="M 4 14 C 12 4, 20 24, 28 14"
              fill="none"
              stroke="#3A9ED4"
              strokeWidth="4.5"
              strokeLinecap="round"
            />
            <Circle cx="4" cy="14" r="3.5" fill="#3A9ED4" />
            <Circle cx="28" cy="14" r="3.5" fill="#3A9ED4" />
          </Svg>
          <View style={{ flexDirection: 'row', gap: 1 }}>
            <ZooExhibitAnimalSvg animal="duck" size={s(24)} />
            <ZooExhibitAnimalSvg animal="duck" size={s(24)} />
          </View>
        </View>
      );
    case 'letter-line-match':
      return (
        <View style={[styles.previewRow, { alignItems: 'center', gap: 2 }]}>
          <View
            style={{
              width: s(28),
              height: s(32),
              borderRadius: s(8),
              backgroundColor: '#F5EFFF',
              borderWidth: 2,
              borderColor: '#6A44A3',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text style={{ fontSize: s(18), fontWeight: '900', color: '#60389C' }}>
              L
            </Text>
          </View>
          <Svg width={s(28)} height={s(24)} viewBox="0 0 34 28">
            <Path
              d="M 4 14 C 13 4, 21 24, 30 14"
              fill="none"
              stroke="#8F62CC"
              strokeWidth="4.5"
              strokeLinecap="round"
            />
            <Circle cx="4" cy="14" r="3.5" fill="#8F62CC" />
            <Circle cx="30" cy="14" r="3.5" fill="#8F62CC" />
          </Svg>
          <ZooExhibitAnimalSvg animal="lion" size={s(36)} />
        </View>
      );
    case 'trace-trail':
      return (
        <View style={[styles.previewRow, { alignItems: 'center', gap: 4 }]}>
          <Svg width={s(52)} height={s(46)} viewBox="0 0 64 56">
            <Path
              d="M 14 48 L 32 8 L 50 48 M 20 34 L 44 34"
              stroke="#E6CFA3"
              strokeWidth="11"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
            <Path
              d="M 14 48 L 32 8 L 43 32"
              stroke="#E51A1A"
              strokeWidth="5.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
            <Path
              d="M 20 34 L 44 34"
              stroke="#B5894A"
              strokeWidth="2.8"
              strokeDasharray="4 4"
              strokeLinecap="round"
              fill="none"
            />
            <Circle cx="32" cy="8" r="6.5" fill="#2BB84D" stroke="#FFFFFF" strokeWidth="2" />
            <Path
              d="M 48 12 L 50.2 16.8 L 55.4 17.4 L 51.6 21 L 52.5 26.2 L 48 23.6 L 43.5 26.2 L 44.4 21 L 40.6 17.4 L 45.8 16.8 Z"
              fill="#FFD94A"
              stroke="#9C6200"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
          </Svg>
          <View
            style={{
              minWidth: s(34),
              height: s(34),
              borderRadius: s(9),
              backgroundColor: '#FFF5D6',
              borderWidth: 2,
              borderColor: '#C47E22',
              paddingHorizontal: 4,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text style={{ fontSize: s(13), fontWeight: '900', color: '#B35D12' }} numberOfLines={1}>
              123
            </Text>
          </View>
        </View>
      );
    case 'zoo-playground':
      return (
        <View style={[styles.previewRow, { alignItems: 'center', gap: 2 }]}>
          <ZooExhibitAnimalSvg animal="gorilla" size={s(42)} />
          <View style={{ alignItems: 'center', marginTop: -s(6) }}>
            <Svg width={s(24)} height={s(20)} viewBox="0 0 36 26">
              <Path d="M 4 22 A 14 14 0 0 1 32 22" stroke="#E51A1A" strokeWidth="4" fill="none" strokeLinecap="round" />
              <Path d="M 8 22 A 10 10 0 0 1 28 22" stroke="#FFE01B" strokeWidth="3.5" fill="none" strokeLinecap="round" />
              <Path d="M 12 22 A 6 6 0 0 1 24 22" stroke="#1578E8" strokeWidth="3.2" fill="none" strokeLinecap="round" />
            </Svg>
            <ZooExhibitAnimalSvg animal="elephant" size={s(34)} />
          </View>
        </View>
      );
  }
};

export const HomeScreen: React.FC = () => {
  const {
    isUnlocked,
    isMuted,
    starsEarned,
    hasNewAccessory,
    bedtimeSecondsLeft,
    toggleMute,
    canPlayFreeSample,
    openGame,
    openParentGate,
    openStarJar,
  } = useApp();
  const { isTablet, isTabletLandscape } = useResponsive();

  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const gridScrollRef = useRef<React.ComponentRef<typeof ScrollView> | null>(null);

  const canFullscreen =
    Platform.OS === 'web' &&
    typeof document !== 'undefined' &&
    Boolean(document.fullscreenEnabled);

  const [isFullscreen, setIsFullscreen] = useState<boolean>(() =>
    canFullscreen ? Boolean(document.fullscreenElement) : false
  );

  useEffect(() => {
    if (!canFullscreen) return;
    const syncFullscreen = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', syncFullscreen);
    return () => {
      document.removeEventListener('fullscreenchange', syncFullscreen);
    };
  }, [canFullscreen]);

  const toggleFullscreen = useCallback(() => {
    if (!canFullscreen) return;
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    } else {
      document.documentElement?.requestFullscreen?.().catch(() => {});
    }
  }, [canFullscreen]);

  const handleSelectCategory = useCallback((cat: CategoryFilter) => {
    soundEngine.unlock();
    soundEngine.playPop();
    setCategoryFilter(cat);
    gridScrollRef.current?.scrollTo({ y: 0, animated: true });
  }, []);

  const filteredGames =
    categoryFilter === 'all'
      ? GAMES
      : GAMES.filter((g) => g.category === categoryFilter);

  const previewScale = isTabletLandscape ? 0.94 : isTablet ? 1.1 : 0.96;
  const mascotSize = isTabletLandscape ? 168 : isTablet ? 180 : 144;
  const signW = isTabletLandscape ? 270 : isTablet ? 310 : 268;
  const signH = isTabletLandscape ? 74 : isTablet ? 84 : 72;

  const renderToyboxButton = () => (
    <TactileButton
      onPress={openStarJar}
      accessibilityLabel={`Open Whit's Toybox (${starsEarned} stars)`}
      style={styles.toyboxBtnWrap}
    >
      <View
        style={[
          styles.starPlaque,
          isTablet && styles.starPlaqueTablet,
          hasNewAccessory && styles.starPlaqueGiftGlow,
        ]}
      >
        <MiniStarJarIcon
          starsEarned={starsEarned}
          size={isTablet ? 34 : 28}
        />
        <Text
          style={[
            styles.toyboxBtnLabel,
            isTablet && { fontSize: 17 },
          ]}
          numberOfLines={1}
        >
          Whit’s Toybox
        </Text>
        <View style={styles.toyboxStarChip}>
          <StarIcon size={isTablet ? 16 : 14} filled />
          <Text
            style={[
              styles.starCountText,
              isTablet && { fontSize: 17 },
            ]}
          >
            {starsEarned}
          </Text>
        </View>
        {hasNewAccessory && <View style={styles.newGiftDot} />}
      </View>
    </TactileButton>
  );

  const renderCategoryTabs = () => (
    <View style={[styles.catBarWrap, isTablet && { marginBottom: 12 }]}>
      <View style={[styles.catBar, isTablet && styles.catBarTablet]}>
        {GAME_CATEGORIES.map((cat) => {
          const active = categoryFilter === cat.id;
          return (
            <TactileButton
              key={cat.id}
              onPress={() => handleSelectCategory(cat.id)}
              accessibilityLabel={`Filter ${cat.label} games`}
            >
              <View
                style={[
                  styles.catPill,
                  isTablet && styles.catPillTablet,
                  { flexDirection: 'row', alignItems: 'center', gap: 5 },
                  active && {
                    backgroundColor: cat.activeBg,
                    borderColor: cat.activeBorder,
                    borderWidth: 2.5,
                  },
                ]}
              >
                <StoryIcon name={cat.icon} size={isTablet ? 17 : 14} />
                <Text
                  style={[
                    styles.catPillText,
                    isTablet && styles.catPillTextTablet,
                    active && styles.catPillTextActive,
                  ]}
                  numberOfLines={1}
                >
                  {cat.label}
                </Text>
              </View>
            </TactileButton>
          );
        })}
      </View>
    </View>
  );

  const renderUnlockBanner = () =>
    !isUnlocked ? (
      <TactileButton
        onPress={() => openParentGate(null)}
        accessibilityLabel={`Unlock all games for ${UNLOCK_PRICE_DISPLAY}`}
        style={[
          styles.unlockWrap,
          isTabletLandscape && { marginTop: 12 },
        ]}
      >
        <View
          style={[
            styles.unlockPlaque,
            isTablet && styles.unlockPlaqueTablet,
            starsEarned >= 3 && { borderColor: COLORS.sunGold, borderWidth: 3 },
          ]}
        >
          <View style={styles.unlockLeft}>
            <View
              style={[
                styles.crownCircle,
                isTablet && { width: 44, height: 44, borderRadius: 22 },
              ]}
            >
              <CrownIcon size={isTablet ? 25 : 22} color="#FFD23F" />
            </View>
            <View style={{ flex: 1 }}>
              <Text
                style={[
                  styles.unlockTitle,
                  isTablet && { fontSize: 15.5 },
                ]}
              >
                Unlock All {GAMES.length} Zoo Games ({UNLOCK_PRICE_DISPLAY})
              </Text>
              <Text
                style={[
                  styles.unlockSub,
                  isTablet && { fontSize: 12.5 },
                ]}
              >
                One-time • No subscriptions • Ad-free & offline
              </Text>
            </View>
          </View>
          <View style={styles.unlockLockPill}>
            {starsEarned >= 3 ? (
              <StarIcon size={17} color={COLORS.sunGold} />
            ) : (
              <LockIcon size={16} color={COLORS.woodDark} />
            )}
          </View>
        </View>
      </TactileButton>
    ) : (
      <TactileButton
        onPress={() => openParentGate(null)}
        accessibilityLabel="Open Parent Corner"
        style={[
          styles.footerWrap,
          isTabletLandscape && { marginTop: 12 },
        ]}
      >
        <View style={styles.unlockedFooterPill}>
          <CrownIcon size={19} color="#FFD23F" />
          <Text style={styles.unlockedFooterText}>
            All {GAMES.length} Zoo Games Unlocked • Parent Corner
          </Text>
        </View>
      </TactileButton>
    );

  const renderGameGrid = () => (
    <View
      style={[
        styles.grid,
        isTabletLandscape
          ? styles.gridTabletLandscape
          : isTablet
          ? styles.gridTablet
          : null,
      ]}
    >
      {filteredGames.map((game) => {
        const locked = !game.isFree && !isUnlocked;
        const hasFreeSample = locked && canPlayFreeSample(game.id);

        return (
          <TactileButton
            key={game.id}
            onPress={() => openGame(game.id, game.isFree)}
            accessibilityLabel={
              hasFreeSample
                ? `Try ${game.title} (1 Free Sample Round)`
                : locked
                ? `${game.title} (Locked)`
                : `Play ${game.title}`
            }
            style={
              isTabletLandscape
                ? styles.cardColumnTabletLandscape
                : isTablet
                ? styles.cardColumnTablet
                : styles.cardColumnPhone
            }
          >
            <View
              style={[
                styles.plaqueOuter,
                isTablet && styles.plaqueOuterTablet,
                {
                  backgroundColor: game.plaqueBg,
                  borderColor: game.plaqueBorder,
                },
                locked && !hasFreeSample && styles.plaqueLocked,
              ]}
            >
              {/* Brass wooden plaque pins */}
              <View style={[styles.pinDot, styles.pinTL]} />
              <View style={[styles.pinDot, styles.pinTR]} />

              {/* Daily Free Try Ribbon, Lock Badge, or Unlocked Sparkle */}
              {hasFreeSample ? (
                <View
                  style={[
                    styles.sampleTryBadge,
                    isTablet && styles.sampleTryBadgeTablet,
                    { flexDirection: 'row', alignItems: 'center', gap: 3 },
                  ]}
                >
                  <StoryIcon name="gift" size={isTablet ? 13 : 11} />
                  <Text
                    style={[
                      styles.sampleTryBadgeText,
                      isTablet && { fontSize: 11.5 },
                    ]}
                  >
                    Free Try
                  </Text>
                </View>
              ) : locked ? (
                <View
                  style={[
                    styles.lockBadge,
                    isTablet && styles.lockBadgeTablet,
                  ]}
                >
                  <LockIcon size={isTablet ? 18 : 15} color="#7A4800" />
                </View>
              ) : !game.isFree ? (
                <View style={styles.unlockedSparkle}>
                  <StarIcon size={isTablet ? 22 : 19} color="#FFD23F" />
                </View>
              ) : null}

              {/* Warm recessed storybook exhibit preview */}
              <View
                style={[
                  styles.plaqueInner,
                  isTabletLandscape
                    ? styles.plaqueInnerLandscape
                    : isTablet
                    ? styles.plaqueInnerTablet
                    : null,
                  { backgroundColor: game.plaqueInner },
                  locked && !hasFreeSample && { opacity: 0.84 },
                ]}
              >
                <GameCardPreview id={game.id} scale={previewScale} />
              </View>

              <Text
                style={[
                  styles.gameTitle,
                  isTabletLandscape
                    ? styles.gameTitleLandscape
                    : isTablet
                    ? styles.gameTitleTablet
                    : null,
                ]}
                numberOfLines={1}
              >
                {game.title}
              </Text>
            </View>
          </TactileButton>
        );
      })}
    </View>
  );

  return (
    <View
      style={[
        styles.container,
        isTabletLandscape
          ? styles.containerTabletLandscape
          : isTablet
          ? styles.containerTabletPortrait
          : null,
      ]}
    >
      <HomeAmbientLayer />

      {/* Top Bar: Quiet Parent & Audio Controls on Top-Right (top-left kept open so exiting games via Home never accidentally taps Whit's Toybox!) */}
      <View style={[styles.topBar, isTablet && styles.topBarTablet]}>
        <View style={[styles.parentCorner, isTablet && { gap: 12 }]}>
          {bedtimeSecondsLeft !== null && bedtimeSecondsLeft > 0 && (
            <TactileButton
              onPress={() => openParentGate(null)}
              accessibilityLabel="Bedtime timer active"
            >
              <View style={[styles.bedtimeTopChip, { flexDirection: 'row', alignItems: 'center', gap: 4 }]}>
                <StoryIcon name="moon" size={14} />
                <Text style={styles.bedtimeTopChipText}>
                  {Math.ceil(bedtimeSecondsLeft / 60)}m
                </Text>
              </View>
            </TactileButton>
          )}

          {canFullscreen && (
            <TactileButton
              onPress={toggleFullscreen}
              accessibilityLabel={
                isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'
              }
              style={{ width: isTablet ? 52 : 44 }}
            >
              <View
                style={[
                  styles.woodenIconPill,
                  isTablet && { width: 52, height: 52, borderRadius: 20 },
                ]}
              >
                <FullscreenIcon
                  active={isFullscreen}
                  size={isTablet ? 24 : 20}
                  color={COLORS.woodDark}
                />
              </View>
            </TactileButton>
          )}

          <TactileButton
            onPress={toggleMute}
            accessibilityLabel={isMuted ? 'Unmute sounds' : 'Mute sounds'}
            style={{ width: isTablet ? 52 : 44 }}
          >
            <View
              style={[
                styles.woodenIconPill,
                isTablet && { width: 52, height: 52, borderRadius: 20 },
              ]}
            >
              <SoundIcon
                muted={isMuted}
                size={isTablet ? 25 : 21}
                color={COLORS.woodDark}
              />
            </View>
          </TactileButton>

          <TactileButton
            onPress={() => openParentGate(null)}
            accessibilityLabel="Parent Corner and Unlock"
            style={{ width: isTablet ? 116 : 96 }}
          >
            <View
              style={[
                styles.parentPlaqueBtn,
                isTablet && { height: 52, borderRadius: 20, paddingHorizontal: 16 },
              ]}
            >
              <LockIcon
                unlocked={isUnlocked}
                size={isTablet ? 20 : 17}
                color={COLORS.woodDark}
              />
              <Text
                style={[
                  styles.parentBtnText,
                  isTablet && { fontSize: 15 },
                ]}
              >
                Parents
              </Text>
            </View>
          </TactileButton>
        </View>
      </View>

      {/* Main Zoo Park Entrance Layout */}
      {isTabletLandscape ? (
        <View style={styles.landscapeBody}>
          {/* Left Hero Column: Sunlit Whit + Carved Entrance Signpost + Whit's Toybox + Unlock */}
          <View style={styles.landscapeHeroCol}>
            <View style={styles.heroGlowWrap}>
              <Svg
                width={216}
                height={216}
                viewBox="0 0 100 100"
                style={styles.sunHaloSvg}
                pointerEvents="none"
              >
                <Defs>
                  <RadialGradient id="whitHaloLand" cx="50%" cy="50%" r="50%">
                    <Stop offset="0" stopColor="#FFF7CC" stopOpacity="0.62" />
                    <Stop offset="0.58" stopColor="#FFF2B3" stopOpacity="0.28" />
                    <Stop offset="1" stopColor="#FFF2B3" stopOpacity="0" />
                  </RadialGradient>
                </Defs>
                <Circle cx="50" cy="50" r="50" fill="url(#whitHaloLand)" />
              </Svg>
              <WhitMascot
                mood="wave"
                size={mascotSize}
                interactive
                cycleAccessoryOnTap
              />
            </View>

            <AnimatedSignpost width={signW} height={signH} fontSize={30} />

            {renderToyboxButton()}

            <View style={styles.landscapeUnlockSlot}>
              {renderUnlockBanner()}
            </View>
          </View>

          {/* Right Zoo Exhibits Grid: Category Tabs + Scrollable Storybook Wooden Plaques */}
          <View style={styles.landscapeGridCol}>
            {renderCategoryTabs()}
            <ScrollView
              ref={gridScrollRef}
              style={{ flex: 1, width: '100%' }}
              contentContainerStyle={{ paddingVertical: 8, paddingHorizontal: 4 }}
              showsVerticalScrollIndicator={false}
            >
              {renderGameGrid()}
            </ScrollView>
          </View>
        </View>
      ) : (
        <ScrollView
          ref={gridScrollRef}
          contentContainerStyle={[
            styles.scrollContent,
            isTablet && styles.scrollContentTablet,
          ]}
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.hero, isTablet && { marginBottom: 14 }]}>
            <View style={styles.heroGlowWrap}>
              <Svg
                width={isTablet ? 228 : 182}
                height={isTablet ? 228 : 182}
                viewBox="0 0 100 100"
                style={styles.sunHaloSvg}
                pointerEvents="none"
              >
                <Defs>
                  <RadialGradient id="whitHaloPort" cx="50%" cy="50%" r="50%">
                    <Stop offset="0" stopColor="#FFF7CC" stopOpacity="0.58" />
                    <Stop offset="0.58" stopColor="#FFF2B3" stopOpacity="0.26" />
                    <Stop offset="1" stopColor="#FFF2B3" stopOpacity="0" />
                  </RadialGradient>
                </Defs>
                <Circle cx="50" cy="50" r="50" fill="url(#whitHaloPort)" />
              </Svg>
              <WhitMascot
                mood="wave"
                size={mascotSize}
                interactive
                cycleAccessoryOnTap
              />
            </View>
            <AnimatedSignpost
              width={signW}
              height={signH}
              fontSize={isTablet ? 31 : undefined}
            />
            {renderToyboxButton()}
          </View>

          {renderCategoryTabs()}
          {renderGameGrid()}
          {renderUnlockBanner()}
        </ScrollView>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
  },
  containerTabletPortrait: {
    maxWidth: 840,
  },
  containerTabletLandscape: {
    maxWidth: 1220,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 4,
    zIndex: 40,
  },
  topBarTablet: {
    paddingHorizontal: 28,
    paddingTop: 14,
    paddingBottom: 6,
  },
  toyboxBtnWrap: {
    marginTop: 10,
    alignSelf: 'center',
  },
  starPlaque: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.woodPale,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 3,
    borderColor: COLORS.woodBorder,
    borderBottomWidth: 6,
    shadowColor: '#3D220D',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.16,
    shadowRadius: 5,
    elevation: 4,
  },
  starPlaqueTablet: {
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 3.5,
    borderBottomWidth: 7,
    gap: 10,
  },
  starPlaqueGiftGlow: {
    borderColor: COLORS.sunGold,
    backgroundColor: '#FFF5CC',
  },
  toyboxBtnLabel: {
    fontSize: 15,
    fontWeight: '900',
    color: COLORS.woodDark,
    letterSpacing: 0.2,
  },
  toyboxStarChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFF8DE',
    borderWidth: 2,
    borderColor: '#E8B84B',
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  newGiftDot: {
    position: 'absolute',
    top: -3,
    right: -3,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#F4C542',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  starCountText: {
    fontSize: 15,
    fontWeight: '900',
    color: COLORS.woodDark,
  },
  parentCorner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  woodenIconPill: {
    width: 44,
    height: 44,
    borderRadius: 18,
    backgroundColor: COLORS.cream,
    borderWidth: 2.5,
    borderColor: COLORS.woodBorder,
    borderBottomWidth: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  parentPlaqueBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 44,
    paddingHorizontal: 12,
    borderRadius: 18,
    backgroundColor: COLORS.woodPale,
    borderWidth: 2.5,
    borderColor: COLORS.woodBorder,
    borderBottomWidth: 5,
  },
  parentBtnText: {
    fontSize: 13,
    fontWeight: '900',
    color: COLORS.woodDark,
  },
  /* iPad Landscape 2-column full-screen Zoo Park Entrance */
  landscapeBody: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 22,
    paddingBottom: 16,
    gap: 20,
  },
  landscapeHeroCol: {
    width: '28%',
    minWidth: 268,
    alignItems: 'center',
    justifyContent: 'center',
  },
  landscapeGridCol: {
    flex: 1,
    height: '100%',
    overflow: 'hidden',
  },
  landscapeUnlockSlot: {
    width: '100%',
    maxWidth: 310,
  },
  scrollContent: {
    paddingTop: 16,
    paddingHorizontal: 16,
    paddingBottom: 30,
  },
  scrollContentTablet: {
    paddingTop: 20,
    paddingHorizontal: 28,
    paddingBottom: 36,
  },
  hero: {
    alignItems: 'center',
    marginTop: 0,
    marginBottom: 14,
  },
  heroGlowWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  sunHaloSvg: {
    position: 'absolute',
  },
  signpostWrap: {
    marginTop: -14,
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  signTitleOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  appTitle: {
    fontSize: 27,
    fontWeight: '900',
    color: '#FFFDF5',
    letterSpacing: 0.5,
    textShadowColor: '#593315',
    textShadowOffset: { width: 0, height: 2.5 },
    textShadowRadius: 1,
  },
  picnicPillWrap: {
    marginTop: 10,
    alignSelf: 'center',
  },
  picnicPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: '#FFF6E0',
    borderRadius: 999,
    borderWidth: 2.8,
    borderColor: '#C87849',
    borderBottomWidth: 6,
    borderBottomColor: '#9E562E',
    paddingVertical: 6,
    paddingHorizontal: 16,
    shadowColor: '#4A2B14',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 8,
    elevation: 5,
  },
  picnicPillTablet: {
    paddingVertical: 8,
    paddingHorizontal: 20,
    gap: 12,
  },
  picnicCopyCol: {
    alignItems: 'center',
  },
  picnicTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: COLORS.woodDark,
  },
  picnicSub: {
    fontSize: 11,
    fontWeight: '700',
    color: '#A85832',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    columnGap: 12,
    rowGap: 14,
  },
  gridTablet: {
    justifyContent: 'center',
    gap: 16,
  },
  gridTabletLandscape: {
    justifyContent: 'center',
    gap: 12,
  },
  cardColumnPhone: {
    width: '47.5%',
  },
  cardColumnTablet: {
    width: '30.5%',
    minWidth: 196,
  },
  cardColumnTabletLandscape: {
    width: '23.2%',
    minWidth: 152,
  },
  plaqueOuter: {
    width: '100%',
    borderRadius: 28,
    borderWidth: 3.5,
    borderBottomWidth: 8,
    padding: 7,
    paddingBottom: 11,
    alignItems: 'center',
    position: 'relative',
    shadowColor: '#2B1F14',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 6,
  },
  plaqueOuterTablet: {
    borderRadius: 30,
    borderWidth: 3.8,
    borderBottomWidth: 9,
    padding: 8,
    paddingBottom: 12,
  },
  plaqueLocked: {
    opacity: 0.94,
  },
  pinDot: {
    position: 'absolute',
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: 'rgba(89, 51, 21, 0.36)',
    top: 9,
    zIndex: 4,
  },
  pinTL: { left: 12 },
  pinTR: { right: 12 },
  plaqueInner: {
    width: '100%',
    height: 98,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: 'rgba(89, 51, 21, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 7,
    overflow: 'hidden',
  },
  plaqueInnerTablet: {
    height: 126,
    borderRadius: 22,
    marginBottom: 9,
  },
  plaqueInnerLandscape: {
    height: 92,
    borderRadius: 18,
    marginBottom: 6,
  },
  lockBadge: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#FFE066',
    borderWidth: 3,
    borderColor: COLORS.woodDark,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 8,
  },
  lockBadgeTablet: {
    width: 38,
    height: 38,
    borderRadius: 19,
    top: -7,
    right: -7,
  },
  unlockedSparkle: {
    position: 'absolute',
    top: 8,
    right: 8,
    zIndex: 8,
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  previewRowTight: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    zIndex: 2,
  },
  previewStack: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniBubble: {
    backgroundColor: 'rgba(130, 232, 255, 0.38)',
    borderWidth: 2.5,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#137EA8',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.16,
    shadowRadius: 4,
  },
  miniXyloRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 3,
  },
  miniXyloBar: {
    borderRadius: 5,
    borderWidth: 1.8,
    borderColor: COLORS.woodDark,
  },
  jigsawFrameMini: {
    backgroundColor: '#D69B57',
    padding: 5,
    borderRadius: 14,
    borderWidth: 2.5,
    borderColor: '#7C4B1B',
  },
  jigsawMini: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  jigsawMiniPiece: {
    borderRadius: 5,
    overflow: 'hidden',
  },
  miniBushWrap: {
    transform: [{ rotate: '-6deg' }],
  },
  miniZooCard: {
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: COLORS.woodDark,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  gameTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: COLORS.ink,
    textAlign: 'center',
  },
  gameTitleTablet: {
    fontSize: 17.5,
  },
  gameTitleLandscape: {
    fontSize: 14.5,
  },
  unlockWrap: {
    marginTop: 18,
    width: '100%',
  },
  unlockPlaque: {
    backgroundColor: '#FFE899',
    borderRadius: 26,
    borderWidth: 3.5,
    borderColor: COLORS.woodDark,
    borderBottomWidth: 8,
    paddingVertical: 13,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#3D220D',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
  unlockPlaqueTablet: {
    borderRadius: 30,
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  unlockLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  crownCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFFDF5',
    borderWidth: 2.5,
    borderColor: COLORS.woodBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unlockTitle: {
    fontSize: 15.5,
    fontWeight: '900',
    color: COLORS.woodDark,
  },
  unlockSub: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#8C5B1A',
    marginTop: 2,
  },
  unlockLockPill: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFD23F',
    borderWidth: 2.5,
    borderColor: COLORS.woodDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerWrap: {
    marginTop: 18,
    alignSelf: 'center',
  },
  unlockedFooterPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.woodPale,
    borderWidth: 2.5,
    borderColor: COLORS.woodBorder,
    borderBottomWidth: 5,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
  },
  unlockedFooterText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.woodDark,
  },
  catBarWrap: {
    alignItems: 'center',
    marginBottom: 10,
    zIndex: 12,
  },
  catBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 249, 236, 0.92)',
    borderRadius: 999,
    borderWidth: 2.5,
    borderColor: COLORS.woodBorder,
    borderBottomWidth: 5,
    padding: 4,
    gap: 4,
  },
  catBarTablet: {
    padding: 5,
    gap: 6,
  },
  catPill: {
    paddingVertical: 6,
    paddingHorizontal: 11,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  catPillTablet: {
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  catPillText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: COLORS.inkMuted,
  },
  catPillTextTablet: {
    fontSize: 14.5,
  },
  catPillTextActive: {
    color: COLORS.woodDark,
    fontWeight: '900',
  },
  sampleTryBadge: {
    position: 'absolute',
    top: -7,
    right: -6,
    backgroundColor: '#FFE066',
    borderRadius: 999,
    borderWidth: 2.5,
    borderColor: COLORS.woodDark,
    paddingHorizontal: 8,
    paddingVertical: 3,
    zIndex: 8,
  },
  sampleTryBadgeTablet: {
    top: -8,
    right: -7,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  sampleTryBadgeText: {
    fontSize: 10,
    fontWeight: '900',
    color: COLORS.woodDark,
  },
  bedtimeTopChip: {
    backgroundColor: '#E5E8FF',
    borderRadius: 16,
    borderWidth: 2.5,
    borderColor: '#4E5BA6',
    borderBottomWidth: 4.5,
    paddingHorizontal: 10,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bedtimeTopChipText: {
    fontSize: 12.5,
    fontWeight: '900',
    color: '#26306B',
  },
});
