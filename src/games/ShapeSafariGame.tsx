import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Polygon, Rect } from 'react-native-svg';
import { STORYBOOK_ASSETS } from '../assets/assetMap';
import { CelebrationOverlay } from '../components/CelebrationOverlay';
import { GameHeader } from '../components/GameHeader';
import { SnapBurst } from '../components/SnapBurst';
import { StoryIcon } from '../components/StorybookIcons';
import { TactileButton } from '../components/TactileButton';
import { WhitMascot, WhitMood } from '../components/WhitMascot';
import { useApp } from '../context/AppContext';
import { useResponsive } from '../hooks/useResponsive';
import { soundEngine } from '../services/sound';
import { COLORS, Difficulty } from '../theme';
import { makeInstantTapProps } from '../utils/webTouch';

const INK = '#4A3525';
const ROUNDS_TO_WIN = 6;

type ShapeMode = 'play' | 'board';

export type GeometricShapeId =
  | 'circle'
  | 'square'
  | 'triangle'
  | 'rectangle'
  | 'star'
  | 'heart'
  | 'oval'
  | 'diamond'
  | 'crescent'
  | 'pentagon'
  | 'hexagon'
  | 'octagon';

interface ShapePalette {
  fill: string;
  lightBg: string;
  border: string;
}

const BLOCK_PALETTES: ShapePalette[] = [
  { fill: '#E8534A', lightBg: '#FFE3E0', border: '#A82E26' }, // Berry Red
  { fill: '#2B8BE6', lightBg: '#D8EEFF', border: '#175EA3' }, // Sky Blue
  { fill: '#F6C730', lightBg: '#FFF6CC', border: '#B3850C' }, // Sun Gold
  { fill: '#35A853', lightBg: '#D9F6DE', border: '#1E7033' }, // Jungle Green
  { fill: '#F07F2E', lightBg: '#FFE8D4', border: '#AE4F12' }, // Papaya Orange
  { fill: '#8E5CD6', lightBg: '#EDE0FF', border: '#5A3296' }, // Grape Purple
  { fill: '#EC5E9B', lightBg: '#FFE0EE', border: '#AD3168' }, // Hibiscus Pink
  { fill: '#28A6A8', lightBg: '#D6F5F5', border: '#176E70' }, // Lagoon Teal
];

interface ShapeDef {
  id: GeometricShapeId;
  name: string;
  clue: string;
  tier: Difficulty;
  defaultPaletteIdx: number;
  noteFreq: number;
  stickerAnimal: string;
  /** Optional vertex coordinates (in 0..100 viewBox) to highlight countable corners on the Shape Board */
  corners?: readonly [number, number][];
}

const SHAPE_POOL: ShapeDef[] = [
  {
    id: 'circle',
    name: 'Circle',
    clue: 'Round like a ball!',
    tier: 1,
    defaultPaletteIdx: 0,
    noteFreq: 261.63,
    stickerAnimal: 'lion',
  },
  {
    id: 'square',
    name: 'Square',
    clue: '4 equal sides!',
    tier: 1,
    defaultPaletteIdx: 3,
    noteFreq: 293.66,
    stickerAnimal: 'panda',
    corners: [
      [19, 19],
      [81, 19],
      [81, 81],
      [19, 81],
    ],
  },
  {
    id: 'triangle',
    name: 'Triangle',
    clue: '3 pointy sides!',
    tier: 1,
    defaultPaletteIdx: 1,
    noteFreq: 329.63,
    stickerAnimal: 'giraffe',
    corners: [
      [50, 14],
      [86, 82],
      [14, 82],
    ],
  },
  {
    id: 'rectangle',
    name: 'Rectangle',
    clue: '2 long, 2 short!',
    tier: 1,
    defaultPaletteIdx: 4,
    noteFreq: 349.23,
    stickerAnimal: 'elephant',
    corners: [
      [10, 26],
      [90, 26],
      [90, 74],
      [10, 74],
    ],
  },
  {
    id: 'star',
    name: 'Star',
    clue: '5 shiny points!',
    tier: 1,
    defaultPaletteIdx: 2,
    noteFreq: 392.0,
    stickerAnimal: 'monkey',
  },
  {
    id: 'heart',
    name: 'Heart',
    clue: 'Full of love!',
    tier: 1,
    defaultPaletteIdx: 6,
    noteFreq: 440.0,
    stickerAnimal: 'pig',
  },
  {
    id: 'oval',
    name: 'Oval',
    clue: 'Stretched like an egg!',
    tier: 2,
    defaultPaletteIdx: 7,
    noteFreq: 493.88,
    stickerAnimal: 'penguin',
  },
  {
    id: 'diamond',
    name: 'Diamond',
    clue: 'Flies like a kite!',
    tier: 2,
    defaultPaletteIdx: 5,
    noteFreq: 523.25,
    stickerAnimal: 'toucan',
    corners: [
      [50, 10],
      [80, 50],
      [50, 90],
      [20, 50],
    ],
  },
  {
    id: 'crescent',
    name: 'Crescent',
    clue: 'Shaped like the moon!',
    tier: 2,
    defaultPaletteIdx: 2,
    noteFreq: 587.33,
    stickerAnimal: 'whale',
  },
  {
    id: 'pentagon',
    name: 'Pentagon',
    clue: '5 sides like a house!',
    tier: 3,
    defaultPaletteIdx: 3,
    noteFreq: 659.25,
    stickerAnimal: 'hippo',
    corners: [
      [50, 12],
      [86, 39],
      [72, 83],
      [28, 83],
      [14, 39],
    ],
  },
  {
    id: 'hexagon',
    name: 'Hexagon',
    clue: '6 sides like honeycomb!',
    tier: 3,
    defaultPaletteIdx: 4,
    noteFreq: 698.46,
    stickerAnimal: 'frog',
    corners: [
      [50, 11],
      [84, 30.5],
      [84, 69.5],
      [50, 89],
      [16, 69.5],
      [16, 30.5],
    ],
  },
  {
    id: 'octagon',
    name: 'Octagon',
    clue: '8 sides like a stop sign!',
    tier: 3,
    defaultPaletteIdx: 0,
    noteFreq: 783.99,
    stickerAnimal: 'turtle',
    corners: [
      [34, 12],
      [66, 12],
      [88, 34],
      [88, 66],
      [66, 88],
      [34, 88],
      [12, 66],
      [12, 34],
    ],
  },
];

interface ShapeChoice {
  shape: ShapeDef;
  palette: ShapePalette;
}

interface ShapeRound {
  target: ShapeDef;
  choices: ShapeChoice[];
}

function getPoolForDifficulty(difficulty: Difficulty): ShapeDef[] {
  return SHAPE_POOL.filter((s) => s.tier <= difficulty);
}

function shuffleArr<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildShapeRound(difficulty: Difficulty, prevTargetId?: GeometricShapeId): ShapeRound {
  const pool = getPoolForDifficulty(difficulty);
  const choiceCount = difficulty === 1 ? 2 : difficulty === 2 ? 3 : 4;
  const candidates = pool.filter((s) => s.id !== prevTargetId);
  const target =
    candidates[Math.floor(Math.random() * candidates.length)] || pool[0];

  const distractors = shuffleArr(pool.filter((s) => s.id !== target.id)).slice(
    0,
    choiceCount - 1
  );
  const pickedShapes = shuffleArr([target, ...distractors]);

  // On Medium & Hard, rotate vibrant colors across shapes so kids learn true geometry (not color cues!)
  const palettes =
    difficulty === 1
      ? pickedShapes.map((s) => BLOCK_PALETTES[s.defaultPaletteIdx])
      : shuffleArr(BLOCK_PALETTES).slice(0, pickedShapes.length);

  return {
    target,
    choices: pickedShapes.map((shape, i) => ({
      shape,
      palette: palettes[i],
    })),
  };
}

/**
 * Crisp zero-gradient painted wooden geometric shape SVG (100% iPad Safari / RNW safe).
 * Supports full smiling toy block style, silhouette outline prompt cue, and optional corner dots.
 */
const GeometricShapeSvg: React.FC<{
  shapeId: GeometricShapeId;
  size: number;
  fill: string;
  outlineOnly?: boolean;
  dashed?: boolean;
  showFace?: boolean;
  corners?: readonly [number, number][];
}> = React.memo(
  ({
    shapeId,
    size,
    fill,
    outlineOnly = false,
    dashed = false,
    showFace = true,
    corners,
  }) => {
    const actualFill = outlineOnly ? 'rgba(255, 250, 236, 0.7)' : fill;
    const strokeCol = outlineOnly ? '#7A542E' : INK;
    const strokeW = outlineOnly ? 4.4 : 4.2;
    const dash = dashed ? '6 5' : undefined;

    const renderBody = () => {
      switch (shapeId) {
        case 'circle':
          return (
            <Circle
              cx="50"
              cy="50"
              r="36"
              fill={actualFill}
              stroke={strokeCol}
              strokeWidth={strokeW}
              strokeDasharray={dash}
            />
          );
        case 'square':
          return (
            <Rect
              x="18"
              y="18"
              width="64"
              height="64"
              rx="6"
              fill={actualFill}
              stroke={strokeCol}
              strokeWidth={strokeW}
              strokeDasharray={dash}
            />
          );
        case 'triangle':
          return (
            <Polygon
              points="50,14 86,82 14,82"
              fill={actualFill}
              stroke={strokeCol}
              strokeWidth={strokeW}
              strokeLinejoin="round"
              strokeDasharray={dash}
            />
          );
        case 'rectangle':
          return (
            <Rect
              x="10"
              y="26"
              width="80"
              height="48"
              rx="6"
              fill={actualFill}
              stroke={strokeCol}
              strokeWidth={strokeW}
              strokeDasharray={dash}
            />
          );
        case 'star':
          return (
            <Polygon
              points="50,10 61,36 89,38 67,56 74,84 50,68 26,84 33,56 11,38 39,36"
              fill={actualFill}
              stroke={strokeCol}
              strokeWidth={strokeW}
              strokeLinejoin="round"
              strokeDasharray={dash}
            />
          );
        case 'heart':
          return (
            <Path
              d="M 50 84 C 45 79 14 58 14 35 C 14 21 25 13 36 13 C 43 13 48 17 50 22 C 52 17 57 13 64 13 C 75 13 86 21 86 35 C 86 58 55 79 50 84 Z"
              fill={actualFill}
              stroke={strokeCol}
              strokeWidth={strokeW}
              strokeLinejoin="round"
              strokeDasharray={dash}
            />
          );
        case 'oval':
          return (
            <Ellipse
              cx="50"
              cy="50"
              rx="26"
              ry="39"
              fill={actualFill}
              stroke={strokeCol}
              strokeWidth={strokeW}
              strokeDasharray={dash}
            />
          );
        case 'diamond':
          return (
            <Polygon
              points="50,10 80,50 50,90 20,50"
              fill={actualFill}
              stroke={strokeCol}
              strokeWidth={strokeW}
              strokeLinejoin="round"
              strokeDasharray={dash}
            />
          );
        case 'crescent':
          return (
            <Path
              d="M 65 14 C 39 14 20 31 20 52 C 20 74 39 88 64 86 C 72 85 78 82 82 77 C 60 80 43 66 43 49 C 43 33 52 21 65 14 Z"
              fill={actualFill}
              stroke={strokeCol}
              strokeWidth={strokeW}
              strokeLinejoin="round"
              strokeDasharray={dash}
            />
          );
        case 'pentagon':
          return (
            <Polygon
              points="50,12 86,39 72,83 28,83 14,39"
              fill={actualFill}
              stroke={strokeCol}
              strokeWidth={strokeW}
              strokeLinejoin="round"
              strokeDasharray={dash}
            />
          );
        case 'hexagon':
          return (
            <Polygon
              points="50,11 84,30.5 84,69.5 50,89 16,69.5 16,30.5"
              fill={actualFill}
              stroke={strokeCol}
              strokeWidth={strokeW}
              strokeLinejoin="round"
              strokeDasharray={dash}
            />
          );
        case 'octagon':
          return (
            <Polygon
              points="34,12 66,12 88,34 88,66 66,88 34,88 12,66 12,34"
              fill={actualFill}
              stroke={strokeCol}
              strokeWidth={strokeW}
              strokeLinejoin="round"
              strokeDasharray={dash}
            />
          );
      }
    };

    // Place cute smiling eyes comfortably inside each shape's visual center
    const faceOffset =
      shapeId === 'triangle'
        ? { x: 0, y: 12 }
        : shapeId === 'crescent'
        ? { x: -12, y: 3 }
        : shapeId === 'star'
        ? { x: 0, y: 3 }
        : shapeId === 'pentagon'
        ? { x: 0, y: 4 }
        : shapeId === 'heart'
        ? { x: 0, y: -3 }
        : { x: 0, y: 0 };

    return (
      <Svg width={size} height={size} viewBox="0 0 100 100">
        {renderBody()}

        {/* Subtle glossy wooden toy shine */}
        {!outlineOnly && shapeId !== 'crescent' && (
          <Ellipse
            cx={shapeId === 'rectangle' ? 30 : 38}
            cy={shapeId === 'triangle' ? 44 : 32}
            rx={shapeId === 'oval' ? 4.5 : 7}
            ry={shapeId === 'rectangle' ? 3.5 : 4.5}
            fill="rgba(255,255,255,0.34)"
          />
        )}

        {/* Friendly storybook face so each shape feels like an adorable wooden buddy */}
        {!outlineOnly && showFace && (
          shapeId === 'crescent' ? (
            <G>
              <Circle cx="27.5" cy="48.5" r="2.6" fill={INK} />
              <Circle cx="36.5" cy="48.5" r="2.6" fill={INK} />
              <Circle cx="26.8" cy="47.5" r="0.9" fill="#FFFFFF" />
              <Circle cx="35.8" cy="47.5" r="0.9" fill="#FFFFFF" />
              <Path
                d="M 28.5 55 Q 32 59.5 36.5 55"
                fill="none"
                stroke={INK}
                strokeWidth="2.6"
                strokeLinecap="round"
              />
            </G>
          ) : (
            <G transform={`translate(${faceOffset.x}, ${faceOffset.y})`}>
              <Circle cx="41.5" cy="46.5" r="3.2" fill={INK} />
              <Circle cx="58.5" cy="46.5" r="3.2" fill={INK} />
              <Circle cx="40.5" cy="45.3" r="1.1" fill="#FFFFFF" />
              <Circle cx="57.5" cy="45.3" r="1.1" fill="#FFFFFF" />
              <Ellipse cx="35.5" cy="52" rx="3.4" ry="2" fill="rgba(255,255,255,0.36)" />
              <Ellipse cx="64.5" cy="52" rx="3.4" ry="2" fill="rgba(255,255,255,0.36)" />
              <Path
                d="M 43 54.5 Q 50 61.5 57 54.5"
                fill="none"
                stroke={INK}
                strokeWidth="3.1"
                strokeLinecap="round"
              />
            </G>
          )
        )}

        {/* Optional countable golden corner dots shown in Shape Board Spotlight */}
        {corners &&
          corners.map(([cx, cy], i) => (
            <Circle
              key={i}
              cx={cx}
              cy={cy}
              r="4.6"
              fill="#FFE478"
              stroke={INK}
              strokeWidth="2.2"
            />
          ))}
      </Svg>
    );
  }
);

interface ShapeChoiceCardProps {
  choice: ShapeChoice;
  size: number;
  artSize: number;
  celebrated: boolean;
  wobbleTick: number;
  burstTick: number | null;
  showLabel: boolean;
  onPress: () => void;
}

const ShapeChoiceCard: React.FC<ShapeChoiceCardProps> = ({
  choice,
  size,
  artSize,
  celebrated,
  wobbleTick,
  burstTick,
  showLabel,
  onPress,
}) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const wobbleAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (celebrated) {
      Animated.sequence([
        Animated.spring(scaleAnim, {
          toValue: 1.13,
          friction: 4,
          tension: 200,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1.03,
          friction: 5,
          tension: 140,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      scaleAnim.setValue(1);
    }
  }, [celebrated, scaleAnim]);

  useEffect(() => {
    if (wobbleTick > 0) {
      wobbleAnim.setValue(0);
      Animated.sequence([
        Animated.timing(wobbleAnim, { toValue: -7, duration: 55, useNativeDriver: true }),
        Animated.timing(wobbleAnim, { toValue: 7, duration: 55, useNativeDriver: true }),
        Animated.timing(wobbleAnim, { toValue: -4, duration: 50, useNativeDriver: true }),
        Animated.timing(wobbleAnim, { toValue: 0, duration: 50, useNativeDriver: true }),
      ]).start();
    }
  }, [wobbleTick, wobbleAnim]);

  const tapProps = makeInstantTapProps(onPress);

  return (
    <Animated.View
      style={{
        transform: [{ translateX: wobbleAnim }, { scale: scaleAnim }],
      }}
    >
      <Pressable
        onPress={tapProps.onPress}
        accessibilityRole="button"
        accessibilityLabel={`${choice.shape.name} shape`}
        style={[
          styles.choiceCard,
          {
            width: size,
            height: showLabel ? size + 16 : size,
            backgroundColor: choice.palette.lightBg,
            borderColor: celebrated ? COLORS.sunGold : choice.palette.border,
            borderRadius: size >= 168 ? 34 : 26,
          },
          celebrated && styles.choiceCardCelebrated,
          tapProps.webStyle,
        ]}
        {...tapProps.webProps}
      >
        <View style={styles.choiceGloss} pointerEvents="none" />
        <GeometricShapeSvg
          shapeId={choice.shape.id}
          size={artSize}
          fill={choice.palette.fill}
        />
        {showLabel && (
          <Text
            style={[
              styles.choiceLabelText,
              { color: choice.palette.border },
              size >= 168 && { fontSize: 20 },
            ]}
            numberOfLines={1}
          >
            {choice.shape.name}
          </Text>
        )}
        {burstTick && (
          <View style={styles.burstOverlay} pointerEvents="none">
            <SnapBurst key={burstTick} size={size * 0.92} />
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
};

/**
 * Shape Safari — Geometric Shape Recognition Quiz + Interactive 12-Shape Sound Board:
 * Teaches Circle, Square, Triangle, Rectangle, Star, Heart, Oval, Diamond, Crescent,
 * Pentagon, Hexagon & Octagon with studio ElevenLabs narration, smart color rotation,
 * wrong-tap naming feedback, and countable corner dots!
 */
export const ShapeSafariGame: React.FC = () => {
  const { addStar, collectSticker, goHome, getSavedDifficulty } = useApp();
  const { isTablet, isTabletLandscape, width } = useResponsive();

  const [mode, setMode] = useState<ShapeMode>('play');
  const [difficulty, setDifficulty] = useState<Difficulty>(() =>
    getSavedDifficulty('shape-safari')
  );
  const [round, setRound] = useState<ShapeRound>(() =>
    buildShapeRound(getSavedDifficulty('shape-safari'))
  );
  const [completed, setCompleted] = useState(0);
  const [celebratedId, setCelebratedId] = useState<GeometricShapeId | null>(null);
  const [burstMap, setBurstMap] = useState<Record<string, number>>({});
  const [wobbleMap, setWobbleMap] = useState<Record<string, number>>({});
  const [whitMood, setWhitMood] = useState<WhitMood>('wave');
  const [feedbackText, setFeedbackText] = useState<string | null>(null);
  const [won, setWon] = useState(false);

  // Shape Board spotlight state
  const [boardShape, setBoardShape] = useState<ShapeDef>(SHAPE_POOL[0]);
  const [boardBurstTick, setBoardBurstTick] = useState<number | null>(null);
  const spotlightScale = useRef(new Animated.Value(1)).current;

  const lockRef = useRef(false);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

  const speakPrompt = useCallback((shape: ShapeDef) => {
    soundEngine.speakWord(`Find the ${shape.name}!`);
  }, []);

  useEffect(() => {
    if (mode !== 'play') return;
    const t = setTimeout(() => {
      speakPrompt(round.target);
    }, 340);
    timersRef.current.push(t);
    return () => clearTimeout(t);
  }, [mode, round.target, speakPrompt]);

  const resetGame = useCallback(
    (nextDiff: Difficulty = difficulty) => {
      clearTimers();
      lockRef.current = false;
      setCompleted(0);
      setCelebratedId(null);
      setBurstMap({});
      setWobbleMap({});
      setWhitMood('wave');
      setFeedbackText(null);
      setWon(false);
      setRound(buildShapeRound(nextDiff));
    },
    [clearTimers, difficulty]
  );

  const handleDifficultyChange = useCallback(
    (nextDiff: Difficulty) => {
      setDifficulty(nextDiff);
      if (mode === 'play') {
        resetGame(nextDiff);
      }
    },
    [mode, resetGame]
  );

  const handleSwitchMode = useCallback(
    (nextMode: ShapeMode) => {
      if (nextMode === mode) return;
      clearTimers();
      lockRef.current = false;
      soundEngine.unlock();
      soundEngine.playPop();
      setMode(nextMode);
      if (nextMode === 'board') {
        setFeedbackText(null);
        soundEngine.speakWord('Shape Board!');
      } else {
        resetGame(difficulty);
      }
    },
    [clearTimers, difficulty, mode, resetGame]
  );

  const handleChoiceTap = useCallback(
    (choice: ShapeChoice) => {
      if (lockRef.current || won) return;
      soundEngine.unlock();

      if (choice.shape.id === round.target.id) {
        lockRef.current = true;
        soundEngine.playNote(choice.shape.noteFreq);
        soundEngine.playMatch();
        soundEngine.speakWord(`Yes! ${choice.shape.name}!`);
        collectSticker(choice.shape.stickerAnimal);

        setCelebratedId(choice.shape.id);
        setWhitMood('cheer');
        setFeedbackText(`${choice.shape.name}! • ${choice.shape.clue}`);
        setBurstMap((prev) => ({ ...prev, [choice.shape.id]: Date.now() }));

        const nextDone = completed + 1;
        setCompleted(nextDone);

        if (nextDone >= ROUNDS_TO_WIN) {
          const winT = setTimeout(() => {
            soundEngine.playWin();
            addStar(1);
            setWon(true);
          }, 1250);
          timersRef.current.push(winT);
        } else {
          const nextT = setTimeout(() => {
            setCelebratedId(null);
            setWhitMood('wave');
            setFeedbackText(null);
            lockRef.current = false;
            setRound(buildShapeRound(difficulty, round.target.id));
          }, 1350);
          timersRef.current.push(nextT);
        }
      } else {
        // Gentle educational redirect: name the tapped shape AND re-prompt the target shape!
        soundEngine.playGentleBounce();
        soundEngine.speakWord(`${choice.shape.name}! Find the ${round.target.name}!`);
        setWobbleMap((prev) => ({
          ...prev,
          [choice.shape.id]: (prev[choice.shape.id] ?? 0) + 1,
        }));
        setFeedbackText(`That’s a ${choice.shape.name}! Find the ${round.target.name}!`);
      }
    },
    [addStar, collectSticker, completed, difficulty, round.target, won]
  );

  const handleBoardTileTap = useCallback(
    (shape: ShapeDef) => {
      soundEngine.unlock();
      soundEngine.playNote(shape.noteFreq);
      soundEngine.speakWord(shape.name);
      collectSticker(shape.stickerAnimal);
      setBoardShape(shape);
      setBoardBurstTick(Date.now());
      spotlightScale.setValue(0.84);
      Animated.spring(spotlightScale, {
        toValue: 1,
        friction: 4.5,
        tension: 180,
        useNativeDriver: true,
      }).start();
    },
    [collectSticker, spotlightScale]
  );

  const choiceCount = round.choices.length;
  const isPhoneFourGrid = !isTablet && choiceCount === 4;
  const cardSize = isTabletLandscape
    ? choiceCount <= 2
      ? 220
      : choiceCount === 3
      ? 194
      : 168
    : isTablet
    ? choiceCount <= 2
      ? 230
      : choiceCount === 3
      ? 186
      : 174
    : choiceCount === 2
    ? Math.min(164, Math.floor((width - 48) / 2))
    : choiceCount === 3
    ? Math.min(114, Math.floor((width - 44) / 3))
    : Math.min(156, Math.floor((width - 46) / 2));

  const artSize = Math.round(cardSize * 0.72);
  const showCardLabels = difficulty === 1;
  const boardPalette = BLOCK_PALETTES[boardShape.defaultPaletteIdx];

  return (
    <View style={styles.container}>
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Image
          source={STORYBOOK_ASSETS.bgClearing}
          style={{ width: '100%', height: '100%' }}
          resizeMode="cover"
        />
        <View style={styles.backdropVeil} />
      </View>

      <GameHeader
        totalSteps={mode === 'play' ? ROUNDS_TO_WIN : 0}
        completedSteps={mode === 'play' ? completed : 0}
        centerTitle={mode === 'board' ? 'Shape Board' : undefined}
        centerIcon={mode === 'board' ? 'star' : undefined}
        difficulty={mode === 'play' ? difficulty : undefined}
        onDifficultyChange={mode === 'play' ? handleDifficultyChange : undefined}
      />

      {/* Mode Switcher: Find Shapes (Quiz) vs Shape Board (Free-Play Explorer) */}
      <View style={styles.modeSwitchWrap}>
        <View style={styles.modePillBar}>
          <TactileButton
            onPress={() => handleSwitchMode('play')}
            accessibilityLabel="Find Shapes quiz mode"
          >
            <View
              style={[
                styles.modeBtn,
                mode === 'play' && styles.modeBtnActive,
              ]}
            >
              <StoryIcon name="target" size={16} color={COLORS.woodDark} />
              <Text
                style={[
                  styles.modeBtnText,
                  mode === 'play' && styles.modeBtnTextActive,
                ]}
              >
                Find Shapes
              </Text>
            </View>
          </TactileButton>

          <TactileButton
            onPress={() => handleSwitchMode('board')}
            accessibilityLabel="Shape Board sound explorer mode"
          >
            <View
              style={[
                styles.modeBtn,
                mode === 'board' && styles.modeBtnActive,
              ]}
            >
              <StoryIcon name="speaker" size={16} color={COLORS.woodDark} />
              <Text
                style={[
                  styles.modeBtnText,
                  mode === 'board' && styles.modeBtnTextActive,
                ]}
              >
                Shape Board
              </Text>
            </View>
          </TactileButton>
        </View>
      </View>

      {mode === 'play' ? (
        <View
          style={[
            styles.playArea,
            isTablet && styles.playAreaTablet,
          ]}
        >
          {/* Whit + Spoken Shape Prompt Ribbon */}
          <View style={styles.promptStage}>
            <WhitMascot
              mood={whitMood}
              size={isTablet ? 116 : 86}
              interactive
              onPress={() => {
                soundEngine.unlock();
                speakPrompt(round.target);
              }}
            />

            <TactileButton
              onPress={() => {
                soundEngine.unlock();
                speakPrompt(round.target);
              }}
              accessibilityLabel={`Hear prompt: Find the ${round.target.name}`}
              style={{ flexShrink: 1 }}
            >
              <View
                style={[
                  styles.promptCard,
                  isTablet && styles.promptCardTablet,
                ]}
              >
                {difficulty <= 2 ? (
                  <View style={styles.promptCueBox}>
                    <GeometricShapeSvg
                      shapeId={round.target.id}
                      size={isTablet ? 52 : 40}
                      fill={BLOCK_PALETTES[round.target.defaultPaletteIdx].fill}
                      outlineOnly={difficulty === 2}
                      dashed={difficulty === 2}
                      showFace={false}
                    />
                  </View>
                ) : (
                  <View style={styles.speakerMedallion}>
                    <StoryIcon name="speaker" size={isTablet ? 24 : 20} color="#5C3404" />
                  </View>
                )}

                <View style={styles.promptCopy}>
                  <Text
                    style={[
                      styles.promptEyebrow,
                      isTablet && { fontSize: 13 },
                    ]}
                  >
                    TAP TO HEAR AGAIN
                  </Text>
                  <Text
                    style={[
                      styles.promptTitle,
                      isTablet && { fontSize: 28 },
                    ]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                  >
                    Find the {round.target.name}!
                  </Text>
                </View>
              </View>
            </TactileButton>
          </View>

          {/* Gentle Teaching / Celebration Feedback Strip */}
          <View style={styles.feedbackSlot}>
            {feedbackText && (
              <View
                style={[
                  styles.feedbackPill,
                  celebratedId && styles.feedbackPillWin,
                ]}
              >
                <Text style={styles.feedbackText} numberOfLines={1}>
                  {feedbackText}
                </Text>
              </View>
            )}
          </View>

          {/* Wooden Shape Choice Cards */}
          <View
            style={[
              styles.choicesRow,
              isPhoneFourGrid && styles.choicesGridPhone,
              isTablet && { gap: 20 },
            ]}
          >
            {round.choices.map((choice) => (
              <ShapeChoiceCard
                key={`${round.target.id}-${choice.shape.id}-${completed}`}
                choice={choice}
                size={cardSize}
                artSize={artSize}
                celebrated={celebratedId === choice.shape.id}
                wobbleTick={wobbleMap[choice.shape.id] ?? 0}
                burstTick={burstMap[choice.shape.id] ?? null}
                showLabel={showCardLabels}
                onPress={() => handleChoiceTap(choice)}
              />
            ))}
          </View>
        </View>
      ) : (
        /* SHAPE BOARD: Free-Play Tap-to-Hear Explorer for all 12 Shapes */
        <ScrollView
          style={{ flex: 1, width: '100%' }}
          contentContainerStyle={[
            styles.boardScrollContent,
            isTablet && styles.boardScrollContentTablet,
          ]}
          showsVerticalScrollIndicator={false}
        >
          {/* Big Interactive Spotlight Card with Countable Corner Dots */}
          <TactileButton
            onPress={() => handleBoardTileTap(boardShape)}
            accessibilityLabel={`Hear ${boardShape.name}: ${boardShape.clue}`}
            style={{ width: '100%' }}
          >
            <View
              style={[
                styles.spotlightCard,
                {
                  backgroundColor: boardPalette.lightBg,
                  borderColor: boardPalette.border,
                },
                isTablet && styles.spotlightCardTablet,
              ]}
            >
              <Animated.View
                style={[
                  styles.spotlightShapeWrap,
                  { transform: [{ scale: spotlightScale }] },
                ]}
              >
                <GeometricShapeSvg
                  shapeId={boardShape.id}
                  size={isTablet ? 124 : 96}
                  fill={boardPalette.fill}
                  corners={boardShape.corners}
                />
                {boardBurstTick && (
                  <View style={styles.burstOverlay} pointerEvents="none">
                    <SnapBurst key={boardBurstTick} size={isTablet ? 132 : 104} />
                  </View>
                )}
              </Animated.View>

              <View style={styles.spotlightCopy}>
                <View style={styles.spotlightTitleRow}>
                  <StoryIcon name="speaker" size={isTablet ? 22 : 18} color={boardPalette.border} />
                  <Text
                    style={[
                      styles.spotlightName,
                      { color: boardPalette.border },
                      isTablet && { fontSize: 34 },
                    ]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                  >
                    {boardShape.name}
                  </Text>
                </View>
                <Text
                  style={[
                    styles.spotlightClue,
                    isTablet && { fontSize: 18 },
                  ]}
                >
                  {boardShape.clue}
                </Text>
                {boardShape.corners && (
                  <View style={styles.cornerPill}>
                    <Text style={styles.cornerPillText}>
                      Count the {boardShape.corners.length} golden corners!
                    </Text>
                  </View>
                )}
              </View>
            </View>
          </TactileButton>

          {/* 12-Shape Wooden Tile Grid */}
          <View
            style={[
              styles.boardGrid,
              isTablet && { gap: 14 },
            ]}
          >
            {SHAPE_POOL.map((shape) => {
              const pal = BLOCK_PALETTES[shape.defaultPaletteIdx];
              const isSelected = boardShape.id === shape.id;
              const tileW = isTabletLandscape
                ? '23.2%'
                : isTablet
                ? '23%'
                : '31%';
              return (
                <Pressable
                  key={shape.id}
                  onPress={() => handleBoardTileTap(shape)}
                  accessibilityRole="button"
                  accessibilityLabel={`Tap ${shape.name}`}
                  style={[
                    styles.boardTile,
                    {
                      width: tileW,
                      backgroundColor: pal.lightBg,
                      borderColor: isSelected ? COLORS.woodDark : pal.border,
                    },
                    isSelected && styles.boardTileActive,
                    Platform.OS === 'web' ? ({ cursor: 'pointer' } as unknown as object) : null,
                  ]}
                >
                  <GeometricShapeSvg
                    shapeId={shape.id}
                    size={isTablet ? 68 : 54}
                    fill={pal.fill}
                  />
                  <Text
                    style={[
                      styles.boardTileName,
                      { color: pal.border },
                      isTablet && { fontSize: 16 },
                    ]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                  >
                    {shape.name}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>
      )}

      <CelebrationOverlay
        visible={won}
        onPlayAgain={() => resetGame(difficulty)}
        onHome={goHome}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  backdropVeil: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(255, 250, 236, 0.2)',
  },
  modeSwitchWrap: {
    alignItems: 'center',
    paddingTop: 4,
    paddingBottom: 6,
    zIndex: 20,
  },
  modePillBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 249, 234, 0.92)',
    borderRadius: 999,
    borderWidth: 2.5,
    borderColor: '#C59A5E',
    padding: 4,
    shadowColor: '#4A3525',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.14,
    shadowRadius: 6,
    elevation: 4,
  },
  modeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
  },
  modeBtnActive: {
    backgroundColor: '#F7CE52',
    borderWidth: 2,
    borderColor: COLORS.woodDark,
  },
  modeBtnText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: COLORS.inkMuted,
  },
  modeBtnTextActive: {
    color: COLORS.woodDark,
    fontWeight: '900',
  },
  playArea: {
    flex: 1,
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    paddingHorizontal: 14,
    paddingBottom: 24,
  },
  playAreaTablet: {
    maxWidth: 960,
    gap: 20,
    paddingHorizontal: 28,
  },
  promptStage: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    width: '100%',
  },
  promptCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    backgroundColor: 'rgba(255, 250, 238, 0.96)',
    borderRadius: 26,
    borderWidth: 3.5,
    borderColor: COLORS.woodDark,
    borderBottomWidth: 7,
    paddingVertical: 10,
    paddingHorizontal: 14,
    shadowColor: '#4A3525',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 6,
  },
  promptCardTablet: {
    borderRadius: 32,
    paddingVertical: 14,
    paddingHorizontal: 22,
    gap: 16,
  },
  promptCueBox: {
    width: 54,
    height: 54,
    borderRadius: 16,
    backgroundColor: '#FFF5D6',
    borderWidth: 2,
    borderColor: '#D6AE5E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  speakerMedallion: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FFE07A',
    borderWidth: 2.5,
    borderColor: '#A66E14',
    alignItems: 'center',
    justifyContent: 'center',
  },
  promptCopy: {
    flexShrink: 1,
    gap: 2,
  },
  promptEyebrow: {
    fontSize: 10.5,
    fontWeight: '900',
    letterSpacing: 0.8,
    color: '#9A6826',
  },
  promptTitle: {
    fontSize: 21,
    fontWeight: '900',
    color: COLORS.woodDark,
  },
  feedbackSlot: {
    minHeight: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  feedbackPill: {
    backgroundColor: 'rgba(255, 249, 232, 0.94)',
    borderRadius: 999,
    borderWidth: 2,
    borderColor: '#C59A5E',
    paddingHorizontal: 16,
    paddingVertical: 6,
  },
  feedbackPillWin: {
    backgroundColor: '#FFF0B8',
    borderColor: '#C68A18',
  },
  feedbackText: {
    fontSize: 14.5,
    fontWeight: '900',
    color: COLORS.woodDark,
  },
  choicesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    width: '100%',
  },
  choicesGridPhone: {
    flexWrap: 'wrap',
    rowGap: 14,
    columnGap: 14,
  },
  choiceCard: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderBottomWidth: 9,
    padding: 8,
    position: 'relative',
    shadowColor: '#4A3525',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.22,
    shadowRadius: 10,
    elevation: 6,
  },
  choiceCardCelebrated: {
    shadowColor: '#E8A530',
    shadowOpacity: 0.48,
    shadowRadius: 16,
  },
  choiceGloss: {
    position: 'absolute',
    top: 6,
    left: 14,
    right: 14,
    height: 12,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.45)',
  },
  choiceLabelText: {
    fontSize: 16,
    fontWeight: '900',
    marginTop: 2,
  },
  burstOverlay: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 24,
  },

  // --- Shape Board Explorer ---
  boardScrollContent: {
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
    paddingHorizontal: 14,
    paddingTop: 6,
    paddingBottom: 28,
    gap: 14,
  },
  boardScrollContentTablet: {
    maxWidth: 900,
    paddingHorizontal: 28,
    gap: 18,
  },
  spotlightCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderRadius: 28,
    borderWidth: 4,
    borderBottomWidth: 8,
    paddingVertical: 14,
    paddingHorizontal: 16,
    shadowColor: '#4A3525',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 6,
  },
  spotlightCardTablet: {
    borderRadius: 34,
    paddingVertical: 18,
    paddingHorizontal: 24,
    gap: 22,
  },
  spotlightShapeWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  spotlightCopy: {
    flex: 1,
    gap: 4,
  },
  spotlightTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  spotlightName: {
    fontSize: 28,
    fontWeight: '900',
    flexShrink: 1,
  },
  spotlightClue: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.woodDark,
  },
  cornerPill: {
    alignSelf: 'flex-start',
    marginTop: 3,
    backgroundColor: 'rgba(255, 252, 240, 0.9)',
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: '#C59A5E',
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  cornerPillText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#7A5424',
  },
  boardGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 10,
    columnGap: 8,
  },
  boardTile: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    borderRadius: 20,
    borderWidth: 3,
    borderBottomWidth: 6,
    paddingVertical: 10,
    paddingHorizontal: 6,
    shadowColor: '#4A3525',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.16,
    shadowRadius: 6,
    elevation: 4,
  },
  boardTileActive: {
    transform: [{ scale: 1.04 }],
    borderWidth: 3.5,
  },
  boardTileName: {
    fontSize: 13.5,
    fontWeight: '900',
    textAlign: 'center',
  },
});
