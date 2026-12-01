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
import Svg, {
  Defs,
  Ellipse,
  LinearGradient,
  Path,
  Rect,
  Stop,
} from 'react-native-svg';
import { STORYBOOK_ASSETS } from '../assets/assetMap';
import {
  AnimatedZooAnimal,
  getAnimalWeight,
} from '../components/AnimatedZooAnimal';
import { CelebrationOverlay } from '../components/CelebrationOverlay';
import {
  DraggablePiece,
  DropAttempt,
  isPointNearRect,
  MeasurableNode,
  measureNodeRect,
} from '../components/DraggablePiece';
import { GameHeader } from '../components/GameHeader';
import { SnapBurst } from '../components/SnapBurst';
import { StoryIcon } from '../components/StorybookIcons';
import { TactileButton } from '../components/TactileButton';
import {
  ExhibitAnimalKind,
  ZooExhibitAnimalSvg,
} from '../components/ZooExhibitAnimals';
import { useApp } from '../context/AppContext';
import { useResponsive } from '../hooks/useResponsive';
import { soundEngine } from '../services/sound';
import { COLORS, Difficulty } from '../theme';
import {
  makeInstantTapProps,
  markWebTouchHandled,
  wasRecentWebTouch,
} from '../utils/webTouch';

type ExhibitId = 'monkeys' | 'aquarium' | 'savanna' | 'sanctuary' | 'arctic' | 'farm';

interface ExhibitAnimalSpot {
  id: string;
  animal: ExhibitAnimalKind;
  /** Center position inside the full-bleed exhibit clearing (phone default) */
  xPct: number;
  yPct: number;
  /** Optional perspective refinement for iPad Portrait (4:3 vertical) */
  tabletPortraitPos?: { xPct: number; yPct: number };
  /** Optional perspective refinement for iPad Landscape (4:3 horizontal) */
  landscapePos?: { xPct: number; yPct: number };
  sizeFactor: number;
}

interface ZooExhibitStage {
  id: string;
  title: string;
  backdrop: ExhibitId;
  badgeColor: string;
  /** Always matches spots[0].animal so the selector icon ALWAYS appears in the round! */
  badgeAnimal: ExhibitAnimalKind;
  spots: ExhibitAnimalSpot[];
}

const SOLVED_EXHIBITS_KEY = 'whits_world_solved_exhibits_v1';

const ANIMAL_LABELS: Record<ExhibitAnimalKind, string> = {
  monkey: 'Monkey',
  toucan: 'Toucan',
  gorilla: 'Gorilla',
  frog: 'Frog',
  whale: 'Whale',
  turtle: 'Turtle',
  octopus: 'Octopus',
  clownfish: 'Clownfish',
  giraffe: 'Giraffe',
  zebra: 'Zebra',
  elephant: 'Elephant',
  lion: 'Lion',
  panda: 'Panda',
  flamingo: 'Flamingo',
  hippo: 'Hippo',
  tiger: 'Tiger',
  penguin: 'Penguin',
  seal: 'Seal',
  polarbear: 'Polar Bear',
  puffin: 'Puffin',
  cow: 'Cow',
  sheep: 'Sheep',
  duck: 'Duck',
  pig: 'Pig',
};

const WATER_ANIMALS = new Set<ExhibitAnimalKind>([
  'whale',
  'turtle',
  'octopus',
  'clownfish',
  'penguin',
  'seal',
  'duck',
  'frog',
  'hippo',
]);

const BIRD_ANIMALS = new Set<ExhibitAnimalKind>(['toucan', 'flamingo', 'puffin']);

function loadSavedSolvedExhibits(): string[] {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(SOLVED_EXHIBITS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((v): v is string => typeof v === 'string')
      : [];
  } catch {
    return [];
  }
}

function saveSolvedExhibits(ids: string[]): void {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SOLVED_EXHIBITS_KEY, JSON.stringify(ids));
  } catch {
    // Ignore storage quota errors
  }
}

const ZOO_EXHIBITS: ZooExhibitStage[] = [
  {
    id: 'monkeys',
    title: 'Jungle Clearing',
    backdrop: 'monkeys',
    badgeColor: '#A9DA9B',
    badgeAnimal: 'monkey',
    spots: [
      {
        id: 'mk-monkey',
        animal: 'monkey',
        xPct: 72,
        yPct: 81,
        tabletPortraitPos: { xPct: 72, yPct: 84 },
        landscapePos: { xPct: 58, yPct: 78 },
        sizeFactor: 0.98,
      },
      {
        id: 'mk-toucan',
        animal: 'toucan',
        xPct: 28,
        yPct: 14,
        tabletPortraitPos: { xPct: 29, yPct: 14 },
        landscapePos: { xPct: 21, yPct: 11 },
        sizeFactor: 0.92,
      },
      {
        id: 'mk-gorilla',
        animal: 'gorilla',
        xPct: 30,
        yPct: 83,
        tabletPortraitPos: { xPct: 30, yPct: 86 },
        landscapePos: { xPct: 24, yPct: 80 },
        sizeFactor: 1.04,
      },
      {
        id: 'mk-frog',
        animal: 'frog',
        xPct: 51,
        yPct: 89,
        tabletPortraitPos: { xPct: 51, yPct: 90 },
        landscapePos: { xPct: 41, yPct: 86 },
        sizeFactor: 0.84,
      },
    ],
  },
  {
    id: 'aquarium',
    title: 'Ocean Aquarium',
    backdrop: 'aquarium',
    badgeColor: '#9EDEEF',
    badgeAnimal: 'whale',
    spots: [
      { id: 'aq-whale', animal: 'whale', xPct: 28, yPct: 29, sizeFactor: 1.06 },
      { id: 'aq-turtle', animal: 'turtle', xPct: 74, yPct: 30, sizeFactor: 0.98 },
      { id: 'aq-octopus', animal: 'octopus', xPct: 74, yPct: 73, sizeFactor: 1.0 },
      { id: 'aq-clownfish', animal: 'clownfish', xPct: 26, yPct: 74, sizeFactor: 0.92 },
    ],
  },
  {
    id: 'savanna',
    title: 'Sunny Savanna',
    backdrop: 'savanna',
    badgeColor: '#F5DF98',
    badgeAnimal: 'giraffe',
    spots: [
      { id: 'sv-giraffe', animal: 'giraffe', xPct: 24, yPct: 34, sizeFactor: 1.1 },
      { id: 'sv-zebra', animal: 'zebra', xPct: 74, yPct: 32, sizeFactor: 0.96 },
      { id: 'sv-elephant', animal: 'elephant', xPct: 74, yPct: 74, sizeFactor: 1.06 },
      { id: 'sv-lion', animal: 'lion', xPct: 28, yPct: 75, sizeFactor: 0.98 },
    ],
  },
  {
    id: 'sanctuary',
    title: 'Bamboo Sanctuary',
    backdrop: 'sanctuary',
    badgeColor: '#BCE2C4',
    badgeAnimal: 'panda',
    spots: [
      { id: 'sn-panda', animal: 'panda', xPct: 26, yPct: 32, sizeFactor: 0.98 },
      { id: 'sn-flamingo', animal: 'flamingo', xPct: 75, yPct: 32, sizeFactor: 1.04 },
      { id: 'sn-hippo', animal: 'hippo', xPct: 73, yPct: 75, sizeFactor: 1.04 },
      { id: 'sn-tiger', animal: 'tiger', xPct: 28, yPct: 75, sizeFactor: 0.98 },
    ],
  },
  {
    id: 'arctic',
    title: 'Arctic Lagoon',
    backdrop: 'arctic',
    badgeColor: '#C5E4F4',
    badgeAnimal: 'penguin',
    spots: [
      {
        id: 'ar-penguin',
        animal: 'penguin',
        xPct: 74,
        yPct: 89,
        tabletPortraitPos: { xPct: 74, yPct: 87 },
        landscapePos: { xPct: 48, yPct: 79 },
        sizeFactor: 0.94,
      },
      {
        id: 'ar-seal',
        animal: 'seal',
        xPct: 25,
        yPct: 64,
        tabletPortraitPos: { xPct: 26, yPct: 63 },
        landscapePos: { xPct: 22, yPct: 46 },
        sizeFactor: 0.96,
      },
      {
        id: 'ar-polarbear',
        animal: 'polarbear',
        xPct: 26,
        yPct: 90,
        tabletPortraitPos: { xPct: 27, yPct: 88 },
        landscapePos: { xPct: 22, yPct: 78 },
        sizeFactor: 1.02,
      },
      {
        id: 'ar-puffin',
        animal: 'puffin',
        xPct: 76,
        yPct: 64,
        tabletPortraitPos: { xPct: 75, yPct: 63 },
        landscapePos: { xPct: 50, yPct: 47 },
        sizeFactor: 0.88,
      },
    ],
  },
  {
    id: 'farm',
    title: 'Happy Farm',
    backdrop: 'farm',
    badgeColor: '#F5DB9A',
    badgeAnimal: 'cow',
    spots: [
      {
        id: 'fm-cow',
        animal: 'cow',
        xPct: 30,
        yPct: 91,
        tabletPortraitPos: { xPct: 30, yPct: 89 },
        landscapePos: { xPct: 21, yPct: 80 },
        sizeFactor: 1.0,
      },
      {
        id: 'fm-sheep',
        animal: 'sheep',
        xPct: 26,
        yPct: 65,
        tabletPortraitPos: { xPct: 26, yPct: 64 },
        landscapePos: { xPct: 22, yPct: 49 },
        sizeFactor: 0.92,
      },
      {
        id: 'fm-duck',
        animal: 'duck',
        xPct: 77,
        yPct: 91,
        tabletPortraitPos: { xPct: 76, yPct: 89 },
        landscapePos: { xPct: 48, yPct: 80 },
        sizeFactor: 0.88,
      },
      {
        id: 'fm-pig',
        animal: 'pig',
        xPct: 74,
        yPct: 64,
        tabletPortraitPos: { xPct: 74, yPct: 63 },
        landscapePos: { xPct: 48, yPct: 46 },
        sizeFactor: 0.94,
      },
    ],
  },
  /* Rounds 7–10: "Visiting Friends" casts across habitats for endless replayability */
  {
    id: 'clearing-visitors',
    title: 'Jungle Visitors',
    backdrop: 'monkeys',
    badgeColor: '#F6CC9D',
    badgeAnimal: 'tiger',
    spots: [
      {
        id: 'cv-tiger',
        animal: 'tiger',
        xPct: 71,
        yPct: 80,
        tabletPortraitPos: { xPct: 71, yPct: 84 },
        landscapePos: { xPct: 57, yPct: 78 },
        sizeFactor: 1.0,
      },
      {
        id: 'cv-toucan',
        animal: 'toucan',
        xPct: 28,
        yPct: 14,
        tabletPortraitPos: { xPct: 29, yPct: 14 },
        landscapePos: { xPct: 21, yPct: 11 },
        sizeFactor: 0.92,
      },
      {
        id: 'cv-elephant',
        animal: 'elephant',
        xPct: 31,
        yPct: 82,
        tabletPortraitPos: { xPct: 31, yPct: 86 },
        landscapePos: { xPct: 25, yPct: 80 },
        sizeFactor: 1.06,
      },
      {
        id: 'cv-panda',
        animal: 'panda',
        xPct: 52,
        yPct: 88,
        tabletPortraitPos: { xPct: 52, yPct: 90 },
        landscapePos: { xPct: 42, yPct: 86 },
        sizeFactor: 0.92,
      },
    ],
  },
  {
    id: 'aquarium-party',
    title: 'Reef Party',
    backdrop: 'aquarium',
    badgeColor: '#B5D9F8',
    badgeAnimal: 'octopus',
    spots: [
      { id: 'ap-octopus', animal: 'octopus', xPct: 28, yPct: 34, sizeFactor: 1.02 },
      { id: 'ap-clownfish', animal: 'clownfish', xPct: 72, yPct: 26, sizeFactor: 0.94 },
      { id: 'ap-whale', animal: 'whale', xPct: 68, yPct: 74, sizeFactor: 1.08 },
      { id: 'ap-turtle', animal: 'turtle', xPct: 26, yPct: 72, sizeFactor: 0.98 },
    ],
  },
  {
    id: 'savanna-oasis',
    title: 'Savanna Oasis',
    backdrop: 'savanna',
    badgeColor: '#F5C98E',
    badgeAnimal: 'lion',
    spots: [
      { id: 'so-lion', animal: 'lion', xPct: 72, yPct: 34, sizeFactor: 1.0 },
      { id: 'so-hippo', animal: 'hippo', xPct: 28, yPct: 76, sizeFactor: 1.04 },
      { id: 'so-giraffe', animal: 'giraffe', xPct: 26, yPct: 32, sizeFactor: 1.1 },
      { id: 'so-monkey', animal: 'monkey', xPct: 73, yPct: 74, sizeFactor: 0.94 },
    ],
  },
  {
    id: 'sanctuary-picnic',
    title: 'Sanctuary Picnic',
    backdrop: 'sanctuary',
    badgeColor: '#F5C7DA',
    badgeAnimal: 'flamingo',
    spots: [
      { id: 'sp-flamingo', animal: 'flamingo', xPct: 28, yPct: 34, sizeFactor: 1.04 },
      { id: 'sp-zebra', animal: 'zebra', xPct: 73, yPct: 34, sizeFactor: 0.98 },
      { id: 'sp-gorilla', animal: 'gorilla', xPct: 71, yPct: 76, sizeFactor: 1.02 },
      { id: 'sp-frog', animal: 'frog', xPct: 30, yPct: 78, sizeFactor: 0.88 },
    ],
  },
];

function getExhibitSpots(
  exhibit: ZooExhibitStage,
  difficulty: Difficulty,
  loopVariant = 0
): ExhibitAnimalSpot[] {
  const shouldMirror =
    loopVariant % 2 === 1 &&
    exhibit.backdrop !== 'monkeys' &&
    exhibit.backdrop !== 'farm';

  const mapped = exhibit.spots.map((spot) =>
    shouldMirror ? { ...spot, xPct: 100 - spot.xPct } : spot
  );

  if (difficulty === 1) {
    if (loopVariant % 2 === 1) {
      return [mapped[1], mapped[3]];
    }
    return [mapped[0], mapped[2]];
  }
  if (difficulty === 2) {
    const skipIdx = (3 - (loopVariant % 4) + 4) % 4;
    return mapped.filter((_, idx) => idx !== skipIdx);
  }
  return mapped;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const EXHIBIT_BACKDROP_MAP: Record<ExhibitId, typeof STORYBOOK_ASSETS.bgClearing> = {
  monkeys: STORYBOOK_ASSETS.bgClearing,
  aquarium: STORYBOOK_ASSETS.bgAquarium,
  savanna: STORYBOOK_ASSETS.bgSavanna,
  sanctuary: STORYBOOK_ASSETS.bgSanctuary,
  arctic: STORYBOOK_ASSETS.bgArctic,
  farm: STORYBOOK_ASSETS.bgFarm,
};

interface AmbientParticleSpec {
  leftPct: number;
  topPct: number;
  size: number;
  color: string;
  borderColor?: string;
  dx: number;
  dy: number;
  duration: number;
  isPetal?: boolean;
}

function getHabitatParticles(exhibit: ExhibitId): AmbientParticleSpec[] {
  switch (exhibit) {
    case 'aquarium':
      return [
        { leftPct: 14, topPct: 82, size: 15, color: 'rgba(225,252,255,0.48)', borderColor: '#FFFFFF', dx: 10, dy: -190, duration: 4800 },
        { leftPct: 24, topPct: 74, size: 10, color: 'rgba(225,252,255,0.42)', borderColor: '#FFFFFF', dx: -8, dy: -165, duration: 4100 },
        { leftPct: 68, topPct: 84, size: 14, color: 'rgba(225,252,255,0.45)', borderColor: '#FFFFFF', dx: -12, dy: -180, duration: 5200 },
        { leftPct: 84, topPct: 76, size: 11, color: 'rgba(225,252,255,0.40)', borderColor: '#FFFFFF', dx: 8, dy: -155, duration: 4400 },
        { leftPct: 48, topPct: 88, size: 9, color: 'rgba(225,252,255,0.40)', borderColor: '#FFFFFF', dx: 6, dy: -140, duration: 3900 },
      ];
    case 'arctic':
      return [
        { leftPct: 12, topPct: 8, size: 9, color: 'rgba(255,255,255,0.88)', dx: 20, dy: 210, duration: 6400 },
        { leftPct: 28, topPct: 16, size: 7, color: 'rgba(255,255,255,0.82)', dx: -16, dy: 190, duration: 5800 },
        { leftPct: 46, topPct: 6, size: 10, color: 'rgba(255,255,255,0.9)', dx: 18, dy: 230, duration: 7000 },
        { leftPct: 66, topPct: 14, size: 8, color: 'rgba(255,255,255,0.84)', dx: -20, dy: 200, duration: 6200 },
        { leftPct: 84, topPct: 10, size: 9, color: 'rgba(255,255,255,0.86)', dx: 14, dy: 220, duration: 6600 },
      ];
    case 'monkeys':
      return [
        { leftPct: 18, topPct: 30, size: 10, color: 'rgba(255, 244, 168, 0.78)', dx: 24, dy: -36, duration: 5200 },
        { leftPct: 42, topPct: 44, size: 8, color: 'rgba(255, 248, 190, 0.75)', dx: -22, dy: -28, duration: 4700 },
        { leftPct: 72, topPct: 32, size: 12, color: 'rgba(130, 194, 98, 0.72)', dx: -28, dy: 80, duration: 6200, isPetal: true },
        { leftPct: 84, topPct: 22, size: 10, color: 'rgba(255, 240, 150, 0.76)', dx: -18, dy: 34, duration: 5400 },
      ];
    case 'savanna':
      return [
        { leftPct: 16, topPct: 36, size: 9, color: 'rgba(255, 244, 186, 0.72)', dx: 42, dy: -16, duration: 6200 },
        { leftPct: 44, topPct: 24, size: 7, color: 'rgba(255, 238, 165, 0.68)', dx: 36, dy: -12, duration: 5500 },
        { leftPct: 68, topPct: 42, size: 10, color: 'rgba(255, 246, 196, 0.7)', dx: 48, dy: -18, duration: 6800 },
        { leftPct: 30, topPct: 58, size: 8, color: 'rgba(255, 240, 175, 0.66)', dx: 32, dy: -10, duration: 5800 },
      ];
    case 'sanctuary':
      return [
        { leftPct: 15, topPct: 14, size: 12, color: 'rgba(252, 198, 214, 0.86)', dx: 32, dy: 140, duration: 6000, isPetal: true },
        { leftPct: 40, topPct: 10, size: 11, color: 'rgba(255, 234, 178, 0.85)', dx: -26, dy: 155, duration: 6600, isPetal: true },
        { leftPct: 65, topPct: 16, size: 12, color: 'rgba(252, 198, 214, 0.84)', dx: 28, dy: 145, duration: 5800, isPetal: true },
        { leftPct: 86, topPct: 12, size: 10, color: 'rgba(202, 236, 186, 0.84)', dx: -24, dy: 135, duration: 6200, isPetal: true },
      ];
    case 'farm':
    default:
      return [
        { leftPct: 20, topPct: 28, size: 9, color: 'rgba(255, 252, 236, 0.85)', dx: 44, dy: -22, duration: 5800 },
        { leftPct: 50, topPct: 22, size: 8, color: 'rgba(255, 246, 194, 0.8)', dx: 38, dy: -14, duration: 5200 },
        { leftPct: 76, topPct: 34, size: 10, color: 'rgba(255, 252, 236, 0.82)', dx: 40, dy: -20, duration: 6400 },
        { leftPct: 36, topPct: 48, size: 7, color: 'rgba(255, 248, 212, 0.78)', dx: 34, dy: -12, duration: 5400 },
      ];
  }
}

/** Single GPU-accelerated pure-View ambient particle (zero SVG!) */
const AmbientParticle: React.FC<{ spec: AmbientParticleSpec; delayMs: number }> =
  React.memo(({ spec, delayMs }) => {
    const prog = useRef(new Animated.Value(0)).current;

    useEffect(() => {
      prog.setValue(0);
      const loop = Animated.loop(
        Animated.sequence([
          Animated.delay(delayMs),
          Animated.timing(prog, {
            toValue: 1,
            duration: spec.duration,
            easing: Easing.linear,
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
    }, [delayMs, prog, spec.duration]);

    const tx = prog.interpolate({
      inputRange: [0, 0.5, 1],
      outputRange: [0, spec.dx * 0.6, spec.dx],
    });
    const ty = prog.interpolate({
      inputRange: [0, 1],
      outputRange: [0, spec.dy],
    });
    const opacity = prog.interpolate({
      inputRange: [0, 0.16, 0.82, 1],
      outputRange: [0, 0.9, 0.82, 0],
    });

    return (
      <Animated.View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: `${spec.leftPct}%`,
          top: `${spec.topPct}%`,
          width: spec.size,
          height: spec.isPetal ? spec.size * 0.68 : spec.size,
          borderRadius: spec.size / 2,
          backgroundColor: spec.color,
          borderWidth: spec.borderColor ? 1.6 : 0,
          borderColor: spec.borderColor || 'transparent',
          opacity,
          transform: [{ translateX: tx }, { translateY: ty }],
        }}
      />
    );
  });

/**
 * Full-bleed edge-to-edge living Zoo Exhibit scenery for ALL 6 worlds!
 * Pure Image + GPU-accelerated View particles (zero full-screen SVGs).
 */
const FullBleedExhibitBackdrop: React.FC<{ exhibit: ExhibitId }> = React.memo(
  ({ exhibit }) => {
    const particles = useMemo(() => getHabitatParticles(exhibit), [exhibit]);
    return (
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Image
          source={EXHIBIT_BACKDROP_MAP[exhibit]}
          style={{ width: '100%', height: '100%' }}
          resizeMode="cover"
        />
        {particles.map((spec, idx) => (
          <AmbientParticle
            key={`${exhibit}-${idx}`}
            spec={spec}
            delayMs={idx * 650}
          />
        ))}
      </View>
    );
  }
);

/** Interactive scenery surprise burst when tapping open background in any habitat */
const HabitatSurpriseBurst: React.FC<{
  x: number;
  y: number;
  exhibit: ExhibitId;
}> = React.memo(({ x, y, exhibit }) => {
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(anim, {
      toValue: 1,
      duration: 620,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
  }, [anim]);

  const palette: Record<ExhibitId, string[]> = {
    monkeys: ['#8BD46E', '#FFE27A', '#A8E07E'],
    aquarium: ['#B8F2FF', '#FFFFFF', '#7FD8F2'],
    savanna: ['#FFE484', '#FFB966', '#FFF3B8'],
    sanctuary: ['#FBC2D4', '#FFF0B8', '#BCE8A8'],
    arctic: ['#FFFFFF', '#CBEFFF', '#E6F8FF'],
    farm: ['#FFF7D6', '#FFE074', '#FFFFFF'],
  };
  const colors = palette[exhibit];
  const dirs = [
    { dx: -34, dy: -28 },
    { dx: 0, dy: -44 },
    { dx: 34, dy: -26 },
    { dx: -26, dy: 14 },
    { dx: 26, dy: 14 },
  ];

  return (
    <View
      pointerEvents="none"
      style={{ position: 'absolute', left: x, top: y, zIndex: 18 }}
    >
      {/* Expanding soft habitat ripple */}
      <Animated.View
        style={{
          position: 'absolute',
          left: -22,
          top: -22,
          width: 44,
          height: 44,
          borderRadius: 22,
          borderWidth: 2.5,
          borderColor: colors[0],
          opacity: anim.interpolate({ inputRange: [0, 1], outputRange: [0.85, 0] }),
          transform: [
            {
              scale: anim.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1.85] }),
            },
          ],
        }}
      />
      {/* Playful habitat droplets / petals / sparkles */}
      {dirs.map((d, idx) => {
        const sz = idx === 1 ? 13 : 10;
        const isBubble = exhibit === 'aquarium';
        return (
          <Animated.View
            key={idx}
            style={{
              position: 'absolute',
              left: -sz / 2,
              top: -sz / 2,
              width: sz,
              height: sz,
              borderRadius: sz / 2,
              backgroundColor: isBubble ? 'rgba(225,252,255,0.55)' : colors[idx % colors.length],
              borderWidth: isBubble ? 1.8 : 0,
              borderColor: '#FFFFFF',
              opacity: anim.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 1, 0] }),
              transform: [
                {
                  translateX: anim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, d.dx],
                  }),
                },
                {
                  translateY: anim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, d.dy],
                  }),
                },
                {
                  scale: anim.interpolate({
                    inputRange: [0, 0.4, 1],
                    outputRange: [0.4, 1.15, 0.6],
                  }),
                },
              ],
            }}
          />
        );
      })}
    </View>
  );
});

/** Cheerful storybook animal name pill that springs in above a matched/tapped animal */
const AnimalNamePill: React.FC<{ label: string }> = React.memo(({ label }) => {
  const pop = useRef(new Animated.Value(0)).current;
  const fade = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.spring(pop, {
        toValue: 1,
        friction: 5,
        tension: 190,
        useNativeDriver: true,
      }),
      Animated.delay(750),
      Animated.timing(fade, {
        toValue: 0,
        duration: 280,
        useNativeDriver: true,
      }),
    ]).start();
  }, [fade, pop]);

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.namePill,
        {
          opacity: fade,
          transform: [
            {
              translateY: pop.interpolate({
                inputRange: [0, 1],
                outputRange: [12, -10],
              }),
            },
            {
              scale: pop.interpolate({
                inputRange: [0, 1],
                outputRange: [0.65, 1],
              }),
            },
          ],
        },
      ]}
    >
      <Text style={styles.namePillText}>{label}!</Text>
    </Animated.View>
  );
});

/** Natural hand-painted birch wood grain surface for the Montessori puzzle board */
const WoodenBoardGrainSvg: React.FC = React.memo(() => (
  <Svg
    width="100%"
    height="100%"
    viewBox="0 0 600 400"
    preserveAspectRatio="none"
    style={StyleSheet.absoluteFill}
    pointerEvents="none"
  >
    <Defs>
      <LinearGradient id="birchFaceGrad" x1="0" y1="0" x2="0.15" y2="1">
        <Stop offset="0" stopColor="#F6E0B1" />
        <Stop offset="0.52" stopColor="#ECCD94" />
        <Stop offset="1" stopColor="#DFB674" />
      </LinearGradient>
      <LinearGradient id="birchSheen" x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0" stopColor="#FFF9E6" stopOpacity="0.42" />
        <Stop offset="0.22" stopColor="#FFF9E6" stopOpacity="0" />
      </LinearGradient>
    </Defs>
    <Rect x="0" y="0" width="600" height="400" fill="url(#birchFaceGrad)" />
    {/* Organic flowing birch wood-grain fibers */}
    <Path
      d="M 0 38 Q 160 22 320 42 T 600 34"
      stroke="#C6904D"
      strokeWidth="2.4"
      fill="none"
      opacity="0.28"
    />
    <Path
      d="M 0 82 Q 190 98 370 76 T 600 88"
      stroke="#B87E3D"
      strokeWidth="2"
      fill="none"
      opacity="0.24"
    />
    <Path
      d="M 0 132 Q 140 116 310 138 T 600 128"
      stroke="#C6904D"
      strokeWidth="2.6"
      fill="none"
      opacity="0.26"
    />
    <Path
      d="M 0 184 Q 210 202 395 178 T 600 192"
      stroke="#B87E3D"
      strokeWidth="1.9"
      fill="none"
      opacity="0.24"
    />
    <Path
      d="M 0 236 Q 170 220 340 242 T 600 230"
      stroke="#C6904D"
      strokeWidth="2.5"
      fill="none"
      opacity="0.28"
    />
    <Path
      d="M 0 288 Q 200 306 410 282 T 600 296"
      stroke="#B87E3D"
      strokeWidth="2"
      fill="none"
      opacity="0.25"
    />
    <Path
      d="M 0 344 Q 150 328 330 350 T 600 340"
      stroke="#C6904D"
      strokeWidth="2.4"
      fill="none"
      opacity="0.28"
    />
    {/* Soft natural wood grain knots */}
    <Ellipse
      cx="118"
      cy="106"
      rx="26"
      ry="7"
      fill="none"
      stroke="#B67C3A"
      strokeWidth="1.8"
      opacity="0.22"
    />
    <Ellipse
      cx="492"
      cy="264"
      rx="30"
      ry="8"
      fill="none"
      stroke="#B67C3A"
      strokeWidth="1.8"
      opacity="0.22"
    />
    <Rect x="0" y="0" width="600" height="400" fill="url(#birchSheen)" />
  </Svg>
));

/** Recessed warm honey-maple wood grain trough for the wooden puzzle piece tray */
const WoodenTrayGrainSvg: React.FC = React.memo(() => (
  <Svg
    width="100%"
    height="100%"
    viewBox="0 0 400 240"
    preserveAspectRatio="none"
    style={StyleSheet.absoluteFill}
    pointerEvents="none"
  >
    <Defs>
      <LinearGradient id="trayWoodGrad" x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0" stopColor="#BA8041" />
        <Stop offset="0.16" stopColor="#CC9352" />
        <Stop offset="1" stopColor="#D7A161" />
      </LinearGradient>
    </Defs>
    <Rect x="0" y="0" width="400" height="240" fill="url(#trayWoodGrad)" />
    <Path
      d="M 0 44 Q 120 32 240 48 T 400 40"
      stroke="#8D5624"
      strokeWidth="2"
      fill="none"
      opacity="0.26"
    />
    <Path
      d="M 0 104 Q 150 118 280 98 T 400 108"
      stroke="#8D5624"
      strokeWidth="1.8"
      fill="none"
      opacity="0.24"
    />
    <Path
      d="M 0 164 Q 130 150 260 170 T 400 160"
      stroke="#8D5624"
      strokeWidth="2"
      fill="none"
      opacity="0.26"
    />
    <Path
      d="M 0 212 Q 160 222 300 206 T 400 216"
      stroke="#8D5624"
      strokeWidth="1.8"
      fill="none"
      opacity="0.22"
    />
  </Svg>
));

/** Balanced Montessori wooden puzzle board slot positions (guarantees generous solid wood margins!) */
function getWoodenBoardSlotPos(
  count: number,
  idx: number,
  innerW: number,
  innerH: number,
  loopVariant: number
): { xPct: number; yPct: number } {
  const isWide = innerW / Math.max(1, innerH) >= 1.5;
  let coords: { xPct: number; yPct: number }[];

  if (count <= 2) {
    coords = [
      { xPct: 29, yPct: 52 },
      { xPct: 71, yPct: 52 },
    ];
  } else if (count === 3) {
    coords = isWide
      ? [
          { xPct: 20, yPct: 50 },
          { xPct: 50, yPct: 53 },
          { xPct: 80, yPct: 50 },
        ]
      : [
          { xPct: 27, yPct: 31 },
          { xPct: 73, yPct: 31 },
          { xPct: 50, yPct: 71 },
        ];
  } else {
    coords = [
      { xPct: 27, yPct: 30 },
      { xPct: 73, yPct: 31 },
      { xPct: 28, yPct: 71 },
      { xPct: 72, yPct: 70 },
    ];
  }

  const base = coords[idx % coords.length];
  return loopVariant % 2 === 1 ? { xPct: 100 - base.xPct, yPct: base.yPct } : base;
}

/** Soft golden shimmer + magnetic ring around silhouettes when dragging, hinting, or hovering */
const PulsingSilhouetteHalo: React.FC<{
  active: boolean;
  hovered: boolean;
  wiggleTick: number;
  size: number;
  children: React.ReactNode;
}> = ({ active, hovered, wiggleTick, size, children }) => {
  const pulse = useRef(new Animated.Value(0)).current;
  const wiggle = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!active && !hovered) {
      pulse.stopAnimation();
      pulse.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: hovered ? 360 : 600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: hovered ? 360 : 600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [active, hovered, pulse]);

  useEffect(() => {
    if (!wiggleTick) return;
    wiggle.setValue(0);
    Animated.sequence([
      Animated.timing(wiggle, { toValue: 1, duration: 85, useNativeDriver: true }),
      Animated.timing(wiggle, { toValue: -1, duration: 110, useNativeDriver: true }),
      Animated.timing(wiggle, { toValue: 0.7, duration: 95, useNativeDriver: true }),
      Animated.timing(wiggle, { toValue: 0, duration: 95, useNativeDriver: true }),
    ]).start();
  }, [wiggle, wiggleTick]);

  const haloOpacity = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: hovered ? [0.46, 0.85] : [0.22, 0.56],
  });
  const haloScale = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: hovered ? [1.02, 1.18] : [0.96, 1.12],
  });
  const wiggleRot = wiggle.interpolate({
    inputRange: [-1, 1],
    outputRange: ['-8deg', '8deg'],
  });

  return (
    <Animated.View
      style={{
        width: size,
        height: size,
        alignItems: 'center',
        justifyContent: 'center',
        transform: [{ rotate: wiggleRot }],
      }}
    >
      {(active || hovered) && (
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            width: Math.round(size * (hovered ? 1.02 : 0.94)),
            height: Math.round(size * (hovered ? 1.02 : 0.94)),
            borderRadius: Math.round(size * 0.51),
            backgroundColor: hovered ? 'rgba(255, 226, 102, 0.52)' : '#FFE57F',
            borderWidth: hovered ? 3.5 : 0,
            borderColor: '#FFF7C2',
            opacity: haloOpacity,
            transform: [{ scale: haloScale }],
          }}
        />
      )}
      {children}
    </Animated.View>
  );
};

/** Placed living wooden puzzle animal: seats flush in its carved cavity and dances on snap/tap! */
const LivingExhibitAnimal: React.FC<{
  animal: ExhibitAnimalKind;
  size: number;
  seed: number;
  partyMode: boolean;
  onAnimalTap?: () => void;
}> = ({ animal, size, seed, partyMode, onAnimalTap }) => {
  const [animState, setAnimState] = useState<'celebrate' | 'idle'>('celebrate');
  const extraMove = useRef(new Animated.Value(0)).current;
  const [waterTick, setWaterTick] = useState(0);

  useEffect(() => {
    setAnimState('celebrate');
    const t = setTimeout(() => {
      setAnimState('idle');
    }, 980);
    return () => clearTimeout(t);
  }, [animal]);

  const triggerPlayfulMove = () => {
    if (WATER_ANIMALS.has(animal)) {
      setWaterTick(Date.now());
    }
    const lift = BIRD_ANIMALS.has(animal) ? -22 : -12;
    extraMove.setValue(0);
    Animated.sequence([
      Animated.timing(extraMove, {
        toValue: lift,
        duration: 180,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.spring(extraMove, {
        toValue: 0,
        friction: 4,
        tension: 180,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const tapSpeakTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    return () => {
      if (tapSpeakTimerRef.current) clearTimeout(tapSpeakTimerRef.current);
    };
  }, []);

  return (
    <Animated.View style={{ transform: [{ translateY: extraMove }] }}>
      <AnimatedZooAnimal
        state={partyMode ? 'celebrate' : animState}
        size={size}
        seed={seed}
        weight={getAnimalWeight(animal)}
        silentTap
        onTap={() => {
          triggerPlayfulMove();
          soundEngine.playWoodTap();
          soundEngine.playAnimalSound(animal);
          if (tapSpeakTimerRef.current) clearTimeout(tapSpeakTimerRef.current);
          tapSpeakTimerRef.current = setTimeout(() => {
            tapSpeakTimerRef.current = null;
            soundEngine.speakWord(ANIMAL_LABELS[animal]);
          }, 180);
          onAnimalTap?.();
        }}
      >
        <ZooExhibitAnimalSvg animal={animal} size={size} woodStyle="seated" />
      </AnimatedZooAnimal>
      {waterTick > 0 && (
        <HabitatSurpriseBurst
          key={waterTick}
          x={size * 0.5}
          y={size * 0.28}
          exhibit="aquarium"
        />
      )}
    </Animated.View>
  );
};

/**
 * Zoo Exhibits (Full-Bleed Living Storybook Habitats):
 * - All 6 worlds have ambient pure-View motion & tappable background surprises!
 * - "Who Lives Here?" silhouette clue tap + forgiving magnetic hover snap!
 * - Spoken animal names + playful name pills + persistent Zoo Passport progress!
 * - Synchronized victory animal chorus before CelebrationOverlay!
 */
export const ShapeSorterGame: React.FC = () => {
  const { addStar, collectSticker, goHome, getSavedDifficulty } = useApp();
  const { isTablet, isTabletLandscape, width, height } = useResponsive();

  const [difficulty, setDifficulty] = useState<Difficulty>(() =>
    getSavedDifficulty('shape-sorter')
  );
  const [stageIdx, setStageIdx] = useState(0);
  const [solvedExhibits, setSolvedExhibits] = useState<string[]>(() =>
    loadSavedSolvedExhibits()
  );
  const [placedIds, setPlacedIds] = useState<string[]>([]);
  const [burstMap, setBurstMap] = useState<Record<string, number>>({});
  const [namePillMap, setNamePillMap] = useState<Record<string, number>>({});
  const [wiggleMap, setWiggleMap] = useState<Record<string, number>>({});
  const [trayItems, setTrayItems] = useState<ExhibitAnimalSpot[]>(() =>
    shuffle(getExhibitSpots(ZOO_EXHIBITS[0], getSavedDifficulty('shape-sorter'), 0))
  );
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [clueItemId, setClueItemId] = useState<string | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [hoveredSlotId, setHoveredSlotId] = useState<string | null>(null);
  const [hintSlotId, setHintSlotId] = useState<string | null>(null);
  const [partyMode, setPartyMode] = useState(false);
  const [won, setWon] = useState(false);
  const [surpriseBurst, setSurpriseBurst] = useState<{
    x: number;
    y: number;
    tick: number;
  } | null>(null);

  const slotRefs = useRef<Record<string, MeasurableNode>>({});
  const stageNodeRef = useRef<MeasurableNode>(null);
  const clueTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hintTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const audioTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clearAudioTimers = useCallback(() => {
    audioTimersRef.current.forEach(clearTimeout);
    audioTimersRef.current = [];
  }, []);

  const currentExhibit = ZOO_EXHIBITS[stageIdx % ZOO_EXHIBITS.length];
  const loopVariant = Math.floor(stageIdx / ZOO_EXHIBITS.length);
  const activeSpots = getExhibitSpots(currentExhibit, difficulty, loopVariant);
  const hitPadding =
    difficulty <= 2 ? (isTablet ? 86 : 66) : isTablet ? 74 : 56;

  useEffect(() => {
    return () => {
      if (clueTimerRef.current) clearTimeout(clueTimerRef.current);
      if (hintTimerRef.current) clearTimeout(hintTimerRef.current);
      clearAudioTimers();
    };
  }, [clearAudioTimers]);

  const startStage = useCallback(
    (nextIdx: number, nextDiff: Difficulty = difficulty) => {
      clearAudioTimers();
      const ex = ZOO_EXHIBITS[nextIdx % ZOO_EXHIBITS.length];
      const nextLoop = Math.floor(nextIdx / ZOO_EXHIBITS.length);
      setStageIdx(nextIdx);
      setPlacedIds([]);
      setBurstMap({});
      setNamePillMap({});
      setWiggleMap({});
      setTrayItems(shuffle(getExhibitSpots(ex, nextDiff, nextLoop)));
      setSelectedId(null);
      setClueItemId(null);
      setDraggingId(null);
      setHoveredSlotId(null);
      setHintSlotId(null);
      setPartyMode(false);
      setWon(false);
      setSurpriseBurst(null);
    },
    [clearAudioTimers, difficulty]
  );

  const handleDifficultyChange = useCallback(
    (nextDiff: Difficulty) => {
      setDifficulty(nextDiff);
      startStage(stageIdx, nextDiff);
    },
    [stageIdx, startStage]
  );

  // Synchronized Victory Chorus before CelebrationOverlay!
  useEffect(() => {
    if (placedIds.length === activeSpots.length && activeSpots.length > 0) {
      setPartyMode(true);

      let completedAllNow = false;
      setSolvedExhibits((prev) => {
        if (prev.includes(currentExhibit.id)) return prev;
        const next = [...prev, currentExhibit.id];
        saveSolvedExhibits(next);
        if (next.length === ZOO_EXHIBITS.length) {
          completedAllNow = true;
        }
        return next;
      });

      // Sparkle burst across all placed animals during the victory chorus!
      const chorusTimer = setTimeout(() => {
        const now = Date.now();
        const bursts: Record<string, number> = {};
        activeSpots.forEach((sp, i) => {
          bursts[sp.id] = now + i;
        });
        setBurstMap(bursts);
        soundEngine.playMatch();
      }, 360);

      const winTimer = setTimeout(() => {
        soundEngine.playWin();
        addStar(completedAllNow ? 2 : 1);
        setWon(true);
      }, 1520);

      return () => {
        clearTimeout(chorusTimer);
        clearTimeout(winTimer);
      };
    }
  }, [placedIds.length, activeSpots.length, addStar, currentExhibit.id]);

  const placeItem = useCallback(
    (itemId: string) => {
      const spot = currentExhibit.spots.find((s) => s.id === itemId);
      soundEngine.playWoodSnap();
      if (spot) {
        collectSticker(spot.animal);
        const sfxT = setTimeout(() => soundEngine.playAnimalSound(spot.animal), 130);
        const speakT = setTimeout(
          () => soundEngine.speakWord(ANIMAL_LABELS[spot.animal]),
          360
        );
        audioTimersRef.current.push(sfxT, speakT);
      }
      setSelectedId(null);
      setClueItemId(null);
      setDraggingId(null);
      setHintSlotId(null);
      setHoveredSlotId(null);
      setPlacedIds((prev) => (prev.includes(itemId) ? prev : [...prev, itemId]));
      const now = Date.now();
      setBurstMap((prev) => ({ ...prev, [itemId]: now }));
      setNamePillMap((prev) => ({ ...prev, [itemId]: now }));
    },
    [currentExhibit, collectSticker]
  );

  const handleDragMove = useCallback(
    async (itemId: string, attempt: DropAttempt) => {
      const rect = await measureNodeRect(slotRefs.current[itemId]);
      if (
        rect &&
        (isPointNearRect({ x: attempt.fingerX, y: attempt.fingerY }, rect, hitPadding) ||
          isPointNearRect(
            { x: attempt.pieceCenterX, y: attempt.pieceCenterY },
            rect,
            hitPadding
          ))
      ) {
        setHoveredSlotId(itemId);
      } else {
        setHoveredSlotId((prev) => (prev === itemId ? null : prev));
      }
    },
    [hitPadding]
  );

  const handleDrop = useCallback(
    async (itemId: string, attempt: DropAttempt): Promise<boolean> => {
      setHoveredSlotId(null);
      setSelectedId(null);
      const rect = await measureNodeRect(slotRefs.current[itemId]);
      if (!rect) return false;

      const hit =
        isPointNearRect({ x: attempt.fingerX, y: attempt.fingerY }, rect, hitPadding) ||
        isPointNearRect(
          { x: attempt.pieceCenterX, y: attempt.pieceCenterY },
          rect,
          hitPadding
        );

      if (hit) {
        placeItem(itemId);
        return true;
      }
      return false;
    },
    [hitPadding, placeItem]
  );

  /**
   * "Who Lives Here?" interactive carved cutout tap:
   * - If the matching wooden piece is already selected -> snaps it right into the board!
   * - If NO piece is selected yet -> wiggles the carved cutout, plays that animal's sound,
   *   and highlights the matching wooden piece in the wooden tray as a playful clue!
   */
  const handleSlotTap = useCallback(
    (slotId: string) => {
      if (placedIds.includes(slotId)) return;
      soundEngine.unlock();

      if (selectedId === slotId) {
        placeItem(slotId);
        return;
      }

      if (selectedId) {
        soundEngine.playGentleBounce();
        setHintSlotId(selectedId);
        if (hintTimerRef.current) clearTimeout(hintTimerRef.current);
        hintTimerRef.current = setTimeout(() => {
          setHintSlotId((prev) => (prev === selectedId ? null : prev));
        }, 1200);
        return;
      }

      const spot = activeSpots.find((s) => s.id === slotId);
      if (spot) {
        soundEngine.playWoodTap();
        soundEngine.playAnimalSound(spot.animal);
        setWiggleMap((prev) => ({ ...prev, [slotId]: Date.now() }));
        setClueItemId(slotId);
        if (clueTimerRef.current) clearTimeout(clueTimerRef.current);
        clueTimerRef.current = setTimeout(() => {
          setClueItemId((prev) => (prev === slotId ? null : prev));
        }, 1500);
      }
    },
    [activeSpots, placedIds, placeItem, selectedId]
  );

  const handlePieceTap = useCallback(
    (itemId: string) => {
      soundEngine.unlock();
      soundEngine.playWoodTap();
      const spot = activeSpots.find((s) => s.id === itemId);
      if (spot) {
        soundEngine.playAnimalSound(spot.animal);
      }
      setClueItemId(null);
      setSelectedId((prev) => {
        const next = prev === itemId ? null : itemId;
        if (next) {
          setHintSlotId(next);
          if (hintTimerRef.current) clearTimeout(hintTimerRef.current);
          if (difficulty > 1) {
            hintTimerRef.current = setTimeout(() => {
              setHintSlotId((cur) => (cur === next ? null : cur));
            }, 1800);
          }
        } else {
          setHintSlotId(null);
        }
        return next;
      });
    },
    [activeSpots, difficulty]
  );

  const stageW = isTabletLandscape
    ? Math.min(620, Math.round(width * 0.59))
    : isTablet
    ? Math.min(640, width - 36)
    : Math.min(372, width - 22);
  const stageH = isTabletLandscape
    ? Math.min(460, Math.max(330, height - 210))
    : isTablet
    ? Math.min(520, Math.max(350, height - 375))
    : Math.min(390, Math.max(275, height - 315));

  const boardPad = isTablet ? 14 : 10;
  const boardHeaderH = isTablet ? 44 : 36;
  const innerBoardW = Math.max(200, stageW - boardPad * 2 - 7);
  const innerBoardH = Math.max(180, stageH - boardPad * 2 - boardHeaderH - 18);

  const baseSpotSize = isTablet ? 144 : 98;
  const isPhoneFourTray = !isTablet && activeSpots.length >= 4;
  const phoneFourSlot = Math.min(76, Math.max(66, Math.floor((stageW - 44) / 4)));
  const traySlotSize = isTablet ? 120 : isPhoneFourTray ? phoneFourSlot : 82;
  const trayAnimalSize = isTablet ? 106 : isPhoneFourTray ? phoneFourSlot - 10 : 72;

  /** Playful habitat scenery surprise when tapping anywhere on open background */
  const handleStageBackdropTap = useCallback(
    (evt: {
      nativeEvent: {
        locationX?: number;
        locationY?: number;
        pageX?: number;
        pageY?: number;
      };
    }) => {
      soundEngine.unlock();
      const ne = evt.nativeEvent;
      let localX = typeof ne.locationX === 'number' ? ne.locationX : stageW * 0.5;
      let localY = typeof ne.locationY === 'number' ? ne.locationY : stageH * 0.5;

      if (
        Platform.OS === 'web' &&
        typeof ne.pageX === 'number' &&
        typeof ne.pageY === 'number' &&
        stageNodeRef.current
      ) {
        const raw = stageNodeRef.current as unknown as {
          getBoundingClientRect?: () => DOMRect;
          getNode?: () => HTMLElement;
        };
        const domEl =
          typeof raw.getBoundingClientRect === 'function'
            ? raw
            : typeof raw.getNode === 'function'
            ? raw.getNode()
            : null;
        const rect = domEl?.getBoundingClientRect?.();
        if (rect) {
          localX = ne.pageX - rect.left;
          localY = ne.pageY - rect.top;
        }
      }

      switch (currentExhibit.backdrop) {
        case 'aquarium':
          soundEngine.playBubblePop(Math.floor(Math.random() * 5));
          break;
        case 'arctic':
          soundEngine.playWaterSplash(Math.floor(Math.random() * 5));
          break;
        case 'sanctuary':
          soundEngine.playYumSparkle();
          break;
        case 'savanna':
          soundEngine.playStarCollect(Math.floor(Math.random() * 3));
          break;
        case 'farm':
          soundEngine.playCardFlip();
          break;
        default:
          soundEngine.playPop();
          break;
      }

      setSurpriseBurst({ x: localX, y: localY, tick: Date.now() });
    },
    [currentExhibit.backdrop, stageH, stageW]
  );

  const renderExhibitPicker = () => (
    <View
      style={[
        styles.scenePickerShell,
        isTabletLandscape && styles.scenePickerShellLandscape,
      ]}
    >
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scenePickerRow}
      >
        {ZOO_EXHIBITS.map((ex, idx) => {
          const active = idx === stageIdx % ZOO_EXHIBITS.length;
          const solved = solvedExhibits.includes(ex.id);
          const tabSz = isTablet ? 52 : 42;
          return (
            <TactileButton
              key={ex.id}
              onPress={() => {
                soundEngine.playPop();
                startStage(idx);
              }}
              accessibilityLabel={`Switch to ${ex.title}`}
              style={{ width: tabSz }}
            >
              <View
                style={[
                  styles.sceneDotTab,
                  {
                    width: tabSz,
                    height: tabSz,
                    borderRadius: tabSz / 2,
                    backgroundColor: ex.badgeColor,
                  },
                  active && styles.sceneDotTabActive,
                ]}
              >
                <ZooExhibitAnimalSvg
                  animal={ex.badgeAnimal}
                  size={isTablet ? 40 : 32}
                />
                {solved && (
                  <View style={styles.solvedDot}>
                    <StoryIcon name="check" size={10} color="#FFFFFF" />
                  </View>
                )}
              </View>
            </TactileButton>
          );
        })}
        {/* Compact Zoo Passport progress badge */}
        <View style={[styles.passportPill, { flexDirection: 'row', alignItems: 'center', gap: 4 }]}>
          <StoryIcon name="medal" size={15} />
          <Text style={styles.passportText}>
            {solvedExhibits.length}/{ZOO_EXHIBITS.length}
          </Text>
        </View>
      </ScrollView>
    </View>
  );

  const renderWoodenBoard = () => {
    const count = activeSpots.length;
    const isWideInner = innerBoardW / Math.max(1, innerBoardH) >= 1.5;
    const maxSpotPx =
      count <= 2
        ? Math.min(Math.round(baseSpotSize * 1.16), Math.floor(innerBoardW * 0.4), Math.floor(innerBoardH * 0.72))
        : count === 3 && isWideInner
        ? Math.min(baseSpotSize, Math.floor(innerBoardW * 0.3), Math.floor(innerBoardH * 0.72))
        : Math.min(baseSpotSize, Math.floor(innerBoardW * 0.38), Math.floor(innerBoardH * 0.43));

    return (
      <View
        style={[
          styles.woodBoardOuter,
          isTablet && styles.woodBoardOuterTablet,
          { width: stageW, height: stageH, padding: boardPad, paddingTop: isTablet ? 8 : 6 },
        ]}
      >
        {/* 4 Carved Oak Wooden Corner Dowel Pegs */}
        <View style={[styles.woodCornerDowel, styles.dowelTL]} pointerEvents="none" />
        <View style={[styles.woodCornerDowel, styles.dowelTR]} pointerEvents="none" />
        <View style={[styles.woodCornerDowel, styles.dowelBL]} pointerEvents="none" />
        <View style={[styles.woodCornerDowel, styles.dowelBR]} pointerEvents="none" />

        {/* Inlaid Carved Wooden Exhibit Nameplate Header */}
        <View style={[styles.woodBoardHeaderRow, { height: boardHeaderH }]}>
          <View style={styles.woodNameplate}>
            <View style={styles.brassTack} />
            <ZooExhibitAnimalSvg
              animal={currentExhibit.badgeAnimal}
              size={isTablet ? 24 : 20}
            />
            <Text style={[styles.woodNameplateText, isTablet && { fontSize: 16 }]}>
              {currentExhibit.title}
            </Text>
            <View style={styles.brassTack} />
          </View>
        </View>

        {/* Recessed Natural Birch Wood Puzzle Surface */}
        <View
          ref={stageNodeRef}
          style={[
            styles.woodBoardInner,
            isTablet && styles.woodBoardInnerTablet,
          ]}
        >
          {/* Clipped Wood Grain + Delicate Screen-Printed Habitat Inlay */}
          <View
            style={[
              styles.woodBoardSurfaceClip,
              isTablet && styles.woodBoardSurfaceClipTablet,
            ]}
            pointerEvents="none"
          >
            <WoodenBoardGrainSvg />
            <Image
              source={EXHIBIT_BACKDROP_MAP[currentExhibit.backdrop]}
              style={styles.woodPrintedHabitat}
              resizeMode="cover"
            />
            {/* Decorative inner routed woodworking groove */}
            <View style={styles.woodRoutedGroove} />
          </View>

          {/* Tappable wooden board surface for playful habitat sounds & sparkles */}
          <Pressable
            onPress={(e) => {
              if (wasRecentWebTouch()) return;
              handleStageBackdropTap(e);
            }}
            style={[
              StyleSheet.absoluteFill,
              Platform.OS === 'web'
                ? ({ touchAction: 'manipulation', WebkitTapHighlightColor: 'transparent' } as unknown as object)
                : null,
            ]}
            accessibilityLabel={`Explore ${currentExhibit.title} wooden puzzle board`}
            {...(Platform.OS === 'web'
              ? ({
                  onTouchStart: (e: {
                    changedTouches?: ArrayLike<{ clientX: number; clientY: number }>;
                  }) => {
                    const t = e.changedTouches?.[0];
                    if (!t) return;
                    markWebTouchHandled();
                    handleStageBackdropTap({
                      nativeEvent: {
                        pageX: t.clientX,
                        pageY: t.clientY,
                      },
                    });
                  },
                } as Record<string, unknown>)
              : {})}
          />

          {/* Playful tap sparkle burst */}
          {surpriseBurst && (
            <HabitatSurpriseBurst
              key={surpriseBurst.tick}
              x={surpriseBurst.x}
              y={surpriseBurst.y}
              exhibit={currentExhibit.backdrop}
            />
          )}

          {/* Victory chorus badge before CelebrationOverlay */}
          {partyMode && !won && (
            <View
              style={[styles.partyBanner, { flexDirection: 'row', alignItems: 'center', gap: 6 }]}
              pointerEvents="none"
            >
              <StoryIcon name="sparkle" size={18} />
              <Text style={styles.partyBannerText}>
                {currentExhibit.title} Complete!
              </Text>
              <StoryIcon name="sparkle" size={18} />
            </View>
          )}

          {/* Deeply Routed Wooden Animal Cutouts & Seated Living Wooden Pieces */}
          {activeSpots.map((spot, idx) => {
            const isPlaced = placedIds.includes(spot.id);
            const isDragShimmer =
              !isPlaced && draggingId === spot.id && difficulty <= 2;
            const isHovered = !isPlaced && hoveredSlotId === spot.id;
            const isSelectedEasy = !isPlaced && selectedId === spot.id && difficulty === 1;
            const isHighlighted =
              isHovered ||
              hintSlotId === spot.id ||
              (selectedId === spot.id && difficulty <= 2) ||
              isDragShimmer;

            const animalPx = Math.max(66, Math.round(maxSpotPx * Math.min(1.06, spot.sizeFactor)));
            const boardPos = getWoodenBoardSlotPos(
              count,
              idx,
              innerBoardW,
              innerBoardH,
              loopVariant
            );
            const left = Math.round((boardPos.xPct / 100) * innerBoardW - animalPx / 2);
            const top = Math.round((boardPos.yPct / 100) * innerBoardH - animalPx / 2);
            const slotTap = makeInstantTapProps(
              isPlaced ? undefined : () => handleSlotTap(spot.id),
              isPlaced
            );

            return (
              <Pressable
                key={spot.id}
                onPress={isPlaced ? undefined : slotTap.onPress}
                accessibilityRole="button"
                accessibilityLabel={
                  isPlaced
                    ? `Tap ${ANIMAL_LABELS[spot.animal]}`
                    : `Match ${ANIMAL_LABELS[spot.animal]} wooden puzzle cutout`
                }
                style={[
                  styles.spotAnchor,
                  { left, top, width: animalPx, height: animalPx },
                  !isPlaced ? slotTap.webStyle : null,
                ]}
                {...(!isPlaced ? slotTap.webProps : {})}
              >
                <View
                  ref={(node) => {
                    slotRefs.current[spot.id] = node;
                  }}
                  pointerEvents={isPlaced ? 'auto' : 'none'}
                  style={[
                    styles.shapeSpot,
                    { width: animalPx, height: animalPx },
                    isHighlighted && !isPlaced && styles.shapeSpotPulse,
                  ]}
                >
                  {isPlaced ? (
                    <LivingExhibitAnimal
                      animal={spot.animal}
                      size={animalPx}
                      seed={idx + 1}
                      partyMode={partyMode}
                      onAnimalTap={() => {
                        const now = Date.now();
                        setBurstMap((prev) => ({ ...prev, [spot.id]: now }));
                        setNamePillMap((prev) => ({ ...prev, [spot.id]: now }));
                      }}
                    />
                  ) : (
                    <PulsingSilhouetteHalo
                      active={isDragShimmer || isSelectedEasy}
                      hovered={isHovered}
                      wiggleTick={wiggleMap[spot.id] || 0}
                      size={animalPx}
                    >
                      <AnimatedZooAnimal state="static" size={animalPx}>
                        <ZooExhibitAnimalSvg
                          animal={spot.animal}
                          size={animalPx}
                          woodStyle="cutout"
                          highlighted={isHighlighted}
                        />
                      </AnimatedZooAnimal>
                    </PulsingSilhouetteHalo>
                  )}
                  {burstMap[spot.id] && (
                    <SnapBurst key={burstMap[spot.id]} size={isTablet ? 130 : 100} />
                  )}
                  {namePillMap[spot.id] && (
                    <AnimalNamePill
                      key={namePillMap[spot.id]}
                      label={ANIMAL_LABELS[spot.animal]}
                    />
                  )}
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>
    );
  };

  const renderWoodenTray = () => (
    <View
      style={[
        styles.woodenDock,
        isPhoneFourTray && styles.woodenDockPhoneFour,
        isTablet && styles.woodenDockTablet,
        isTabletLandscape && styles.woodenDockLandscape,
        isTabletLandscape && activeSpots.length <= 2 && { minHeight: 176 },
      ]}
    >
      {/* Clipped carved maple wood trough background (keeps outer tray overflow:visible for dragging!) */}
      <View
        style={[
          styles.woodenTrayBgClip,
          isTablet && styles.woodenTrayBgClipTablet,
        ]}
        pointerEvents="none"
      >
        <WoodenTrayGrainSvg />
        <View style={styles.woodenTrayInnerShadow} />
      </View>

      {trayItems.map((item, idx) => {
        const isPlaced = placedIds.includes(item.id);
        const isSelected = selectedId === item.id;
        const isClued = clueItemId === item.id;
        const isDragging = draggingId === item.id;
        return (
          <View
            key={`${stageIdx}-${difficulty}-${item.id}`}
            style={[
              styles.dockSlot,
              { width: traySlotSize, height: traySlotSize },
              isPlaced && styles.dockSlotPlaced,
              isClued && styles.dockSlotClue,
            ]}
          >
            {!isPlaced && (
              <DraggablePiece
                selected={isSelected}
                dragScale={1.06}
                onDragStateChange={(active) => {
                  if (active) {
                    soundEngine.unlock();
                    soundEngine.playWoodTap();
                  }
                  setDraggingId((prev) =>
                    active ? item.id : prev === item.id ? null : prev
                  );
                }}
                onDragMove={(a) => handleDragMove(item.id, a)}
                onDrop={(a) => handleDrop(item.id, a)}
                onTap={() => handlePieceTap(item.id)}
              >
                <View style={styles.dieCutPieceWrap}>
                  <AnimatedZooAnimal
                    state={isDragging ? 'dragging' : isClued ? 'calling' : 'idle'}
                    size={trayAnimalSize}
                    seed={idx + 11}
                    weight={getAnimalWeight(item.animal)}
                  >
                    <ZooExhibitAnimalSvg
                      animal={item.animal}
                      size={trayAnimalSize}
                      woodStyle="piece"
                      highlighted={isSelected || isClued}
                    />
                  </AnimatedZooAnimal>
                </View>
              </DraggablePiece>
            )}
          </View>
        );
      })}
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Full-bleed edge-to-edge living Zoo Exhibit backdrop surrounding the wooden board */}
      <FullBleedExhibitBackdrop exhibit={currentExhibit.backdrop} />

      <GameHeader
        totalSteps={activeSpots.length}
        completedSteps={placedIds.length}
        difficulty={difficulty}
        onDifficultyChange={handleDifficultyChange}
      />

      {isTabletLandscape ? (
        <>
          <View style={styles.landscapePickerWrap}>{renderExhibitPicker()}</View>
          <View style={styles.playAreaLandscape}>
            <View style={styles.landscapeLeft}>{renderWoodenBoard()}</View>
            <View style={styles.landscapeRight}>{renderWoodenTray()}</View>
          </View>
        </>
      ) : (
        <View style={styles.playArea}>
          {isTablet && renderExhibitPicker()}
          {renderWoodenBoard()}
          {renderWoodenTray()}
          {!isTablet && renderExhibitPicker()}
        </View>
      )}

      <CelebrationOverlay
        visible={won}
        onPlayAgain={() => startStage(stageIdx + 1)}
        onHome={goHome}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    position: 'relative',
  },
  playArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingBottom: 12,
    overflow: 'visible',
  },
  landscapePickerWrap: {
    width: '100%',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 2,
    zIndex: 20,
  },
  playAreaLandscape: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 22,
    paddingHorizontal: 22,
    paddingBottom: 16,
    overflow: 'visible',
  },
  landscapeLeft: {
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  landscapeRight: {
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 50,
    overflow: 'visible',
  },
  /* Heirloom 3D Carved Oak & Birch Wooden Puzzle Board */
  woodBoardOuter: {
    backgroundColor: '#D4954E',
    borderRadius: 24,
    borderWidth: 3.5,
    borderColor: '#563112',
    borderBottomWidth: 12,
    borderBottomColor: '#7A471B',
    position: 'relative',
    zIndex: 10,
    shadowColor: '#2B1606',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.34,
    shadowRadius: 16,
    elevation: 10,
  },
  woodBoardOuterTablet: {
    borderRadius: 30,
    borderBottomWidth: 14,
  },
  woodCornerDowel: {
    position: 'absolute',
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#9E632B',
    borderWidth: 1.6,
    borderColor: '#5B3413',
    zIndex: 12,
  },
  dowelTL: { top: 8, left: 10 },
  dowelTR: { top: 8, right: 10 },
  dowelBL: { bottom: 6, left: 10 },
  dowelBR: { bottom: 6, right: 10 },
  woodBoardHeaderRow: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 5,
    zIndex: 15,
  },
  woodNameplate: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: '#FAE9C6',
    borderRadius: 999,
    borderWidth: 2.2,
    borderColor: '#7A481D',
    borderBottomWidth: 3.5,
    paddingHorizontal: 14,
    paddingVertical: 3,
    shadowColor: '#4A2B12',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.16,
    shadowRadius: 3,
  },
  woodNameplateText: {
    fontSize: 14,
    fontWeight: '900',
    color: COLORS.woodDark,
    letterSpacing: 0.2,
  },
  brassTack: {
    width: 5.5,
    height: 5.5,
    borderRadius: 3,
    backgroundColor: '#B57B3A',
    borderWidth: 1,
    borderColor: '#693F17',
  },
  woodBoardInner: {
    flex: 1,
    width: '100%',
    borderRadius: 16,
    borderWidth: 3,
    borderTopColor: '#996028',
    borderLeftColor: '#B0763B',
    borderRightColor: '#FAE5BA',
    borderBottomColor: '#FAE5BA',
    position: 'relative',
    overflow: 'visible',
  },
  woodBoardInnerTablet: {
    borderRadius: 20,
  },
  woodBoardSurfaceClip: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 13,
    overflow: 'hidden',
  },
  woodBoardSurfaceClipTablet: {
    borderRadius: 17,
  },
  woodPrintedHabitat: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    opacity: 0.16,
  },
  woodRoutedGroove: {
    position: 'absolute',
    top: 7,
    left: 7,
    right: 7,
    bottom: 7,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: 'rgba(130, 78, 30, 0.22)',
  },
  partyBanner: {
    position: 'absolute',
    top: '42%',
    alignSelf: 'center',
    left: '50%',
    marginLeft: -130,
    width: 260,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 999,
    backgroundColor: '#FFF5C2',
    borderWidth: 3,
    borderColor: COLORS.woodDark,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 45,
    shadowColor: '#4A3525',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.24,
    shadowRadius: 12,
    elevation: 6,
  },
  partyBannerText: {
    fontSize: 16,
    fontWeight: '900',
    color: COLORS.woodDark,
    textAlign: 'center',
  },
  namePill: {
    position: 'absolute',
    top: -16,
    paddingVertical: 4,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: '#FFF7D6',
    borderWidth: 2.5,
    borderColor: COLORS.woodDark,
    zIndex: 40,
    shadowColor: '#4A3525',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.22,
    shadowRadius: 6,
    elevation: 5,
  },
  namePillText: {
    fontSize: 14,
    fontWeight: '900',
    color: COLORS.woodDark,
  },
  spotAnchor: {
    position: 'absolute',
  },
  shapeSpot: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  shapeSpotPulse: {
    transform: [{ scale: 1.07 }],
  },
  /* Matching Carved Wooden Puzzle Piece Tray */
  woodenDock: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    alignContent: 'center',
    gap: 8,
    width: '96%',
    maxWidth: 460,
    backgroundColor: '#D4954E',
    borderRadius: 24,
    borderWidth: 3.5,
    borderColor: '#563112',
    borderBottomWidth: 10,
    borderBottomColor: '#7A471B',
    paddingVertical: 10,
    paddingHorizontal: 12,
    minHeight: 100,
    zIndex: 50,
    overflow: 'visible',
    position: 'relative',
    shadowColor: '#2B1606',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.28,
    shadowRadius: 14,
    elevation: 8,
  },
  woodenTrayBgClip: {
    position: 'absolute',
    top: 5,
    left: 5,
    right: 5,
    bottom: 5,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 2,
    borderTopColor: '#8B5421',
    borderLeftColor: '#9E632B',
    borderRightColor: '#F1CFA0',
    borderBottomColor: '#F1CFA0',
  },
  woodenTrayBgClipTablet: {
    top: 7,
    left: 7,
    right: 7,
    bottom: 7,
    borderRadius: 20,
  },
  woodenTrayInnerShadow: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 12,
    backgroundColor: 'rgba(66, 36, 12, 0.2)',
  },
  woodenDockPhoneFour: {
    flexWrap: 'nowrap',
    paddingHorizontal: 8,
    gap: 5,
    minHeight: 92,
  },
  woodenDockTablet: {
    maxWidth: 640,
    borderRadius: 28,
    paddingVertical: 14,
    paddingHorizontal: 18,
    gap: 14,
  },
  woodenDockLandscape: {
    width: 300,
    minHeight: 320,
    borderRadius: 28,
    paddingVertical: 18,
    paddingHorizontal: 14,
    gap: 12,
  },
  dockSlot: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
    borderRadius: 20,
    backgroundColor: 'rgba(92, 50, 16, 0.12)',
    borderWidth: 1.5,
    borderColor: 'rgba(92, 50, 16, 0.14)',
  },
  dockSlotPlaced: {
    backgroundColor: 'rgba(92, 50, 16, 0.08)',
    borderColor: 'rgba(92, 50, 16, 0.1)',
    borderStyle: 'dashed',
  },
  dockSlotClue: {
    backgroundColor: 'rgba(255, 234, 118, 0.45)',
    borderWidth: 3,
    borderColor: '#FFE066',
  },
  dieCutPieceWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  scenePickerShell: {
    maxWidth: '96%',
    backgroundColor: 'rgba(255, 249, 236, 0.54)',
    borderRadius: 999,
    paddingVertical: 4,
    paddingHorizontal: 6,
    zIndex: 15,
  },
  scenePickerShellLandscape: {
    maxWidth: 880,
  },
  scenePickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  sceneDotTab: {
    borderWidth: 2.5,
    borderColor: 'rgba(74, 53, 37, 0.28)',
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 0.8,
    position: 'relative',
    shadowColor: '#4A3525',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.16,
    shadowRadius: 5,
  },
  sceneDotTabActive: {
    borderColor: COLORS.woodDark,
    borderWidth: 3.5,
    opacity: 1,
    transform: [{ scale: 1.08 }],
  },
  passportPill: {
    paddingVertical: 6,
    paddingHorizontal: 11,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 248, 224, 0.92)',
    borderWidth: 2,
    borderColor: 'rgba(122, 82, 44, 0.34)',
    marginLeft: 2,
  },
  passportText: {
    fontSize: 13,
    fontWeight: '900',
    color: COLORS.woodDark,
  },
  solvedDot: {
    position: 'absolute',
    top: -3,
    right: -3,
    width: 17,
    height: 17,
    borderRadius: 8.5,
    backgroundColor: COLORS.emerald,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  solvedDotText: {
    fontSize: 10,
    fontWeight: '900',
    color: '#FFFFFF',
  },
});
