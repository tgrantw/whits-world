import React, { useCallback, useEffect, useRef, useState } from 'react';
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
import { STORYBOOK_ASSETS } from '../assets/assetMap';
import { CelebrationOverlay } from '../components/CelebrationOverlay';
import { GameHeader } from '../components/GameHeader';
import { StarIcon } from '../components/JungleArt';
import {
  BLOCK_PALETTES,
  GeometricShapeId,
  GeometricShapeSvg,
  RealWorldShapeSvg,
  SHAPE_POOL,
  ShapeDef,
  ShapePalette,
} from '../components/ShapeSafariArt';
import { SnapBurst } from '../components/SnapBurst';
import { StoryIcon } from '../components/StorybookIcons';
import { TactileButton } from '../components/TactileButton';
import { WhitMascot, WhitMood } from '../components/WhitMascot';
import { useApp } from '../context/AppContext';
import { useResponsive } from '../hooks/useResponsive';
import { soundEngine } from '../services/sound';
import { COLORS, Difficulty } from '../theme';
import { makeInstantTapProps } from '../utils/webTouch';

const ROUNDS_TO_WIN = 6;
const MASTERY_STORAGE_KEY = 'whits_world_shape_mastery_v1';
const COUNT_WORDS = ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight'];
const COUNT_NOTES = [261.63, 293.66, 329.63, 349.23, 392.0, 440.0, 493.88, 523.25];

type ShapeMode = 'play' | 'hunt' | 'board';

interface ShapeMasteryStore {
  /** Number of clean first-try correct matches per shape (>= 2 earns Gold Mastery Star) */
  hits: Partial<Record<GeometricShapeId, number>>;
  /** Shapes recently missed — gently resurfaced in upcoming rounds for confidence wins */
  practiceQueue: GeometricShapeId[];
}

function readShapeMastery(): ShapeMasteryStore {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(MASTERY_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<ShapeMasteryStore>;
        return {
          hits:
            parsed.hits && typeof parsed.hits === 'object' ? parsed.hits : {},
          practiceQueue: Array.isArray(parsed.practiceQueue)
            ? (parsed.practiceQueue.filter(
                (x) => typeof x === 'string'
              ) as GeometricShapeId[])
            : [],
        };
      }
    } catch {
      // Ignore private browsing storage errors
    }
  }
  return { hits: {}, practiceQueue: [] };
}

function writeShapeMastery(data: ShapeMasteryStore): void {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(MASTERY_STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore private browsing storage errors
    }
  }
}

function isShapeMastered(mastery: ShapeMasteryStore, id: GeometricShapeId): boolean {
  return (mastery.hits[id] ?? 0) >= 2;
}

interface ShapeChoice {
  shape: ShapeDef;
  palette: ShapePalette;
  rotateDeg: number;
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

/** Realistic orientation variety on Hard mode so kids recognize vertical Rectangles & tilted Triangles */
function getHardRotation(shapeId: GeometricShapeId): number {
  if (shapeId === 'rectangle' || shapeId === 'oval') {
    return Math.random() < 0.48 ? 90 : 0;
  }
  if (shapeId === 'triangle') {
    const tilts = [0, -14, 14];
    return tilts[Math.floor(Math.random() * tilts.length)];
  }
  return 0;
}

/**
 * Smart adaptive round builder:
 * Gently resurfaces recently missed shapes and favors unmastered shapes 3:1
 * without ever repeating the exact same target back-to-back.
 */
function buildShapeRound(
  difficulty: Difficulty,
  mastery: ShapeMasteryStore,
  prevTargetId?: GeometricShapeId,
  roundMode: 'play' | 'hunt' = 'play'
): ShapeRound {
  const pool = getPoolForDifficulty(difficulty);
  const choiceCount = difficulty === 1 ? 2 : difficulty === 2 ? 3 : 4;
  const candidates = pool.filter((s) => s.id !== prevTargetId);

  // 1) Check if a recently missed shape is ready for a friendly comeback!
  const duePractice = mastery.practiceQueue
    .map((id) => candidates.find((s) => s.id === id))
    .find(Boolean);

  let target: ShapeDef;
  if (duePractice && Math.random() < 0.65) {
    target = duePractice;
  } else {
    const unmastered = candidates.filter((s) => !isShapeMastered(mastery, s.id));
    const pickPool =
      unmastered.length > 0 && Math.random() < 0.75 ? unmastered : candidates;
    target =
      pickPool[Math.floor(Math.random() * pickPool.length)] ||
      candidates[0] ||
      pool[0];
  }

  const distractors = shuffleArr(pool.filter((s) => s.id !== target.id)).slice(
    0,
    choiceCount - 1
  );
  const pickedShapes = shuffleArr([target, ...distractors]);

  // On Medium & Hard, rotate vibrant colors across geometric blocks so kids learn true shape geometry
  const palettes =
    difficulty === 1
      ? pickedShapes.map((s) => BLOCK_PALETTES[s.defaultPaletteIdx])
      : shuffleArr(BLOCK_PALETTES).slice(0, pickedShapes.length);

  return {
    target,
    choices: pickedShapes.map((shape, i) => ({
      shape,
      palette: palettes[i],
      rotateDeg:
        roundMode === 'play' && difficulty === 3 ? getHardRotation(shape.id) : 0,
    })),
  };
}

interface ShapeChoiceCardProps {
  choice: ShapeChoice;
  index: number;
  isHuntMode: boolean;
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
  index,
  isHuntMode,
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
  const bobAnim = useRef(new Animated.Value(0)).current;

  // Staggered playful alive breathing bob so every shape buddy feels tactile & friendly
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(index * 190),
        Animated.timing(bobAnim, {
          toValue: -4,
          duration: 1250 + index * 110,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(bobAnim, {
          toValue: 0,
          duration: 1250 + index * 110,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [bobAnim, index]);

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
  const huntPalette = BLOCK_PALETTES[choice.shape.defaultPaletteIdx];
  const cardBg = isHuntMode ? '#FFFBF0' : choice.palette.lightBg;
  const cardBorder = celebrated
    ? COLORS.sunGold
    : isHuntMode
    ? huntPalette.border
    : choice.palette.border;

  return (
    <Animated.View
      style={{
        transform: [{ translateX: wobbleAnim }, { scale: scaleAnim }],
      }}
    >
      <Pressable
        onPress={tapProps.onPress}
        accessibilityRole="button"
        accessibilityLabel={
          isHuntMode
            ? `${choice.shape.realThing} shaped like a ${choice.shape.name}`
            : `${choice.shape.name} shape`
        }
        style={[
          styles.choiceCard,
          {
            width: size,
            height: showLabel ? size + 18 : size,
            backgroundColor: cardBg,
            borderColor: cardBorder,
            borderRadius: size >= 168 ? 34 : 26,
          },
          celebrated && styles.choiceCardCelebrated,
          tapProps.webStyle,
        ]}
        {...tapProps.webProps}
      >
        <View style={styles.choiceGloss} pointerEvents="none" />
        <Animated.View style={{ transform: [{ translateY: bobAnim }] }}>
          {isHuntMode ? (
            <RealWorldShapeSvg
              shapeId={choice.shape.id}
              size={artSize}
              showOutlineReveal={celebrated}
            />
          ) : (
            <GeometricShapeSvg
              shapeId={choice.shape.id}
              size={artSize}
              fill={choice.palette.fill}
              wink={celebrated}
              rotateDeg={choice.rotateDeg}
            />
          )}
        </Animated.View>
        {showLabel && (
          <Text
            style={[
              styles.choiceLabelText,
              { color: isHuntMode ? COLORS.woodDark : choice.palette.border },
              size >= 168 && { fontSize: 18 },
            ]}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            {isHuntMode ? choice.shape.realThing : choice.shape.name}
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
 * Shape Safari — Complete Preschool Geometric Shape Mastery Studio:
 * - Mode 1: Find Shapes (3-tier Easy/Med/Hard quiz with color rotation, Hard orientation variety & gentle wrong-tap teaching)
 * - Mode 2: Shape Hunt (match real-world objects like Pizza Slice, Stop Sign & Kite with golden geometric outline reveal!)
 * - Mode 3: Shape Board (interactive 12-shape explorer with Count-the-Corners 1-2-3 voice walk, real-world twin & persistent Mastery Stars!)
 */
export const ShapeSafariGame: React.FC = () => {
  const { addStar, collectSticker, goHome, getSavedDifficulty } = useApp();
  const { isTablet, isTabletLandscape, width } = useResponsive();

  const [mode, setMode] = useState<ShapeMode>('play');
  const [difficulty, setDifficulty] = useState<Difficulty>(() =>
    getSavedDifficulty('shape-safari')
  );
  const [mastery, setMastery] = useState<ShapeMasteryStore>(readShapeMastery);
  const masteryRef = useRef(mastery);
  masteryRef.current = mastery;

  const [round, setRound] = useState<ShapeRound>(() =>
    buildShapeRound(getSavedDifficulty('shape-safari'), readShapeMastery(), undefined, 'play')
  );
  const [completed, setCompleted] = useState(0);
  const [celebratedId, setCelebratedId] = useState<GeometricShapeId | null>(null);
  const [burstMap, setBurstMap] = useState<Record<string, number>>({});
  const [wobbleMap, setWobbleMap] = useState<Record<string, number>>({});
  const [whitMood, setWhitMood] = useState<WhitMood>('wave');
  const [feedbackText, setFeedbackText] = useState<string | null>(null);
  const [won, setWon] = useState(false);

  // Shape Board interactive spotlight & corner-counting state
  const [boardShape, setBoardShape] = useState<ShapeDef>(SHAPE_POOL[2]); // Start on Triangle so Count Corners shines immediately!
  const [boardBurstTick, setBoardBurstTick] = useState<number | null>(null);
  const [litCorners, setLitCorners] = useState(0);
  const [isCountingCorners, setIsCountingCorners] = useState(false);
  const [rimGlow, setRimGlow] = useState(false);
  const [realOutlineReveal, setRealOutlineReveal] = useState(false);
  const spotlightScale = useRef(new Animated.Value(1)).current;

  const roundHadMissRef = useRef(false);
  const lockRef = useRef(false);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
  }, []);

  const stopCornerCount = useCallback(() => {
    clearTimers();
    setLitCorners(0);
    setIsCountingCorners(false);
    setRimGlow(false);
  }, [clearTimers]);

  useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

  const speakPrompt = useCallback((shape: ShapeDef) => {
    soundEngine.speakWord(`Find the ${shape.name}!`);
  }, []);

  useEffect(() => {
    if (mode === 'board') return;
    const t = setTimeout(() => {
      speakPrompt(round.target);
    }, 340);
    timersRef.current.push(t);
    return () => clearTimeout(t);
  }, [mode, round.target, speakPrompt]);

  const resetQuiz = useCallback(
    (nextDiff: Difficulty = difficulty, nextMode: 'play' | 'hunt' = mode === 'hunt' ? 'hunt' : 'play') => {
      clearTimers();
      lockRef.current = false;
      roundHadMissRef.current = false;
      setCompleted(0);
      setCelebratedId(null);
      setBurstMap({});
      setWobbleMap({});
      setWhitMood('wave');
      setFeedbackText(null);
      setWon(false);
      setRound(buildShapeRound(nextDiff, masteryRef.current, undefined, nextMode));
    },
    [clearTimers, difficulty, mode]
  );

  const handleDifficultyChange = useCallback(
    (nextDiff: Difficulty) => {
      setDifficulty(nextDiff);
      if (mode !== 'board') {
        resetQuiz(nextDiff, mode);
      }
    },
    [mode, resetQuiz]
  );

  const handleSwitchMode = useCallback(
    (nextMode: ShapeMode) => {
      if (nextMode === mode) return;
      stopCornerCount();
      lockRef.current = false;
      soundEngine.unlock();
      soundEngine.stopVoice();
      soundEngine.playPop();
      setMode(nextMode);
      setRealOutlineReveal(false);

      if (nextMode === 'board') {
        setFeedbackText(null);
        soundEngine.speakWord('Shape Board!');
      } else {
        resetQuiz(difficulty, nextMode);
      }
    },
    [difficulty, mode, resetQuiz, stopCornerCount]
  );

  const updateMastery = useCallback(
    (updater: (prev: ShapeMasteryStore) => ShapeMasteryStore) => {
      setMastery((prev) => {
        const next = updater(prev);
        writeShapeMastery(next);
        return next;
      });
    },
    []
  );

  const handleChoiceTap = useCallback(
    (choice: ShapeChoice) => {
      if (lockRef.current || won || mode === 'board') return;
      soundEngine.unlock();

      if (choice.shape.id === round.target.id) {
        lockRef.current = true;
        const cleanFirstTry = !roundHadMissRef.current;
        const hitBonus = difficulty === 3 ? 2 : 1;

        if (cleanFirstTry) {
          updateMastery((prev) => ({
            hits: {
              ...prev.hits,
              [choice.shape.id]: (prev.hits[choice.shape.id] ?? 0) + hitBonus,
            },
            practiceQueue: prev.practiceQueue.filter((id) => id !== choice.shape.id),
          }));
        } else {
          // Even after a miss, clear from urgent queue once they succeed on a later try? Keep 1 more review!
          updateMastery((prev) => ({
            ...prev,
            hits: {
              ...prev.hits,
              [choice.shape.id]: prev.hits[choice.shape.id] ?? 0,
            },
          }));
        }

        soundEngine.playNote(choice.shape.noteFreq);
        soundEngine.playMatch();
        soundEngine.speakWord(`Yes! ${choice.shape.name}!`);
        collectSticker(choice.shape.stickerAnimal);

        setCelebratedId(choice.shape.id);
        setWhitMood('cheer');
        setFeedbackText(
          mode === 'hunt'
            ? `${choice.shape.realThing} is a ${choice.shape.name}!`
            : `${choice.shape.name}! • ${choice.shape.clue}`
        );
        setBurstMap((prev) => ({ ...prev, [choice.shape.id]: Date.now() }));

        const nextDone = completed + 1;
        setCompleted(nextDone);

        if (nextDone >= ROUNDS_TO_WIN) {
          const winT = setTimeout(() => {
            soundEngine.playWin();
            addStar(1);
            setWon(true);
          }, 1350);
          timersRef.current.push(winT);
        } else {
          const nextT = setTimeout(() => {
            setCelebratedId(null);
            setWhitMood('wave');
            setFeedbackText(null);
            roundHadMissRef.current = false;
            lockRef.current = false;
            setRound(
              buildShapeRound(
                difficulty,
                masteryRef.current,
                round.target.id,
                mode
              )
            );
          }, 1450);
          timersRef.current.push(nextT);
        }
      } else {
        // Gentle educational redirect + add target to spaced-repetition review queue!
        roundHadMissRef.current = true;
        updateMastery((prev) => ({
          ...prev,
          practiceQueue: prev.practiceQueue.includes(round.target.id)
            ? prev.practiceQueue
            : [...prev.practiceQueue, round.target.id].slice(-5),
        }));

        soundEngine.playGentleBounce();
        soundEngine.speakWord(`${choice.shape.name}! Find the ${round.target.name}!`);
        setWobbleMap((prev) => ({
          ...prev,
          [choice.shape.id]: (prev[choice.shape.id] ?? 0) + 1,
        }));
        setFeedbackText(
          mode === 'hunt'
            ? `${choice.shape.realThing} is a ${choice.shape.name}! Find the ${round.target.name}!`
            : `That’s a ${choice.shape.name}! Find the ${round.target.name}!`
        );
      }
    },
    [addStar, collectSticker, completed, difficulty, mode, round.target, updateMastery, won]
  );

  const handleBoardTileTap = useCallback(
    (shape: ShapeDef) => {
      stopCornerCount();
      soundEngine.unlock();
      soundEngine.playNote(shape.noteFreq);
      soundEngine.speakWord(shape.name);
      collectSticker(shape.stickerAnimal);
      setBoardShape(shape);
      setRealOutlineReveal(false);
      setBoardBurstTick(Date.now());
      spotlightScale.setValue(0.84);
      Animated.spring(spotlightScale, {
        toValue: 1,
        friction: 4.5,
        tension: 180,
        useNativeDriver: true,
      }).start();
    },
    [collectSticker, spotlightScale, stopCornerCount]
  );

  /** Interactive Count-the-Corners 1-2-3... voice & sparkle animation on the Shape Board! */
  const handleCountCorners = useCallback(() => {
    stopCornerCount();
    soundEngine.unlock();
    const corners = boardShape.corners;

    if (!corners || corners.length === 0) {
      // Curved smooth shape (Circle, Oval, Heart, Crescent) -> trace glowing rim + sun chime!
      setRimGlow(true);
      setRealOutlineReveal(true);
      setBoardBurstTick(Date.now());
      soundEngine.playSunChime();
      soundEngine.speakWord(boardShape.name);
      const t = setTimeout(() => {
        setRimGlow(false);
      }, 1300);
      timersRef.current.push(t);
      return;
    }

    setIsCountingCorners(true);
    setLitCorners(0);
    const stepMs = 540;

    corners.forEach((_, idx) => {
      const t = setTimeout(() => {
        setLitCorners(idx + 1);
        soundEngine.playNote(COUNT_NOTES[idx % COUNT_NOTES.length]);
        const word = COUNT_WORDS[idx];
        if (word) {
          soundEngine.speakWord(word);
        }
      }, idx * stepMs + 80);
      timersRef.current.push(t);
    });

    const finishT = setTimeout(() => {
      setIsCountingCorners(false);
      setBoardBurstTick(Date.now());
      setRealOutlineReveal(true);
      soundEngine.playMatch();
      soundEngine.speakWord(`Yes! ${boardShape.name}!`);
      spotlightScale.setValue(0.92);
      Animated.spring(spotlightScale, {
        toValue: 1,
        friction: 4,
        tension: 170,
        useNativeDriver: true,
      }).start();
    }, corners.length * stepMs + 340);
    timersRef.current.push(finishT);
  }, [boardShape, spotlightScale, stopCornerCount]);

  const handleTapRealTwin = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playSunChime();
    soundEngine.speakWord(boardShape.name);
    setRealOutlineReveal((prev) => !prev);
    setBoardBurstTick(Date.now());
  }, [boardShape.name]);

  const isHuntMode = mode === 'hunt';
  const choiceCount = round.choices.length;
  const isPhoneFourGrid = !isTablet && choiceCount === 4;
  const cardSize = isTabletLandscape
    ? choiceCount <= 2
      ? 216
      : choiceCount === 3
      ? 190
      : 164
    : isTablet
    ? choiceCount <= 2
      ? 224
      : choiceCount === 3
      ? 182
      : 170
    : choiceCount === 2
    ? Math.min(162, Math.floor((width - 48) / 2))
    : choiceCount === 3
    ? Math.min(112, Math.floor((width - 44) / 3))
    : Math.min(152, Math.floor((width - 46) / 2));

  const artSize = Math.round(cardSize * 0.72);
  const showCardLabels = difficulty === 1;
  const boardPalette = BLOCK_PALETTES[boardShape.defaultPaletteIdx];
  const masteredCount = SHAPE_POOL.filter((s) => isShapeMastered(mastery, s.id)).length;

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
        totalSteps={mode !== 'board' ? ROUNDS_TO_WIN : 0}
        completedSteps={mode !== 'board' ? completed : 0}
        centerTitle={
          mode === 'board'
            ? `Shape Board • ${masteredCount}/${SHAPE_POOL.length}`
            : undefined
        }
        centerIcon={mode === 'board' ? 'star' : undefined}
        difficulty={mode !== 'board' ? difficulty : undefined}
        onDifficultyChange={mode !== 'board' ? handleDifficultyChange : undefined}
      />

      {/* 3-Mode Pill Switcher: Find Shapes | Shape Hunt (Real-World!) | Shape Board */}
      <View style={styles.modeSwitchWrap}>
        <View style={[styles.modePillBar, !isTablet && styles.modePillBarPhone]}>
          <TactileButton
            onPress={() => handleSwitchMode('play')}
            accessibilityLabel="Find Shapes quiz mode"
          >
            <View
              style={[
                styles.modeBtn,
                !isTablet && styles.modeBtnPhone,
                mode === 'play' && styles.modeBtnActive,
              ]}
            >
              <StoryIcon name="target" size={isTablet ? 16 : 13} color={COLORS.woodDark} />
              <Text
                style={[
                  styles.modeBtnText,
                  !isTablet && styles.modeBtnTextPhone,
                  mode === 'play' && styles.modeBtnTextActive,
                ]}
                numberOfLines={1}
              >
                Find Shapes
              </Text>
            </View>
          </TactileButton>

          <TactileButton
            onPress={() => handleSwitchMode('hunt')}
            accessibilityLabel="Shape Hunt real-world objects mode"
          >
            <View
              style={[
                styles.modeBtn,
                !isTablet && styles.modeBtnPhone,
                mode === 'hunt' && styles.modeBtnActive,
              ]}
            >
              <StoryIcon name="sparkle" size={isTablet ? 16 : 13} color={COLORS.woodDark} />
              <Text
                style={[
                  styles.modeBtnText,
                  !isTablet && styles.modeBtnTextPhone,
                  mode === 'hunt' && styles.modeBtnTextActive,
                ]}
                numberOfLines={1}
              >
                Shape Hunt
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
                !isTablet && styles.modeBtnPhone,
                mode === 'board' && styles.modeBtnActive,
              ]}
            >
              <StoryIcon name="speaker" size={isTablet ? 16 : 13} color={COLORS.woodDark} />
              <Text
                style={[
                  styles.modeBtnText,
                  !isTablet && styles.modeBtnTextPhone,
                  mode === 'board' && styles.modeBtnTextActive,
                ]}
                numberOfLines={1}
              >
                Shape Board
              </Text>
            </View>
          </TactileButton>
        </View>
      </View>

      {mode !== 'board' ? (
        <View style={[styles.playArea, isTablet && styles.playAreaTablet]}>
          {/* Whit + Spoken Shape Prompt Ribbon */}
          <View style={styles.promptStage}>
            <WhitMascot
              mood={whitMood}
              size={isTablet ? 114 : 84}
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
                      outlineOnly={difficulty === 2 || isHuntMode}
                      dashed={difficulty === 2}
                      showFace={false}
                    />
                  </View>
                ) : (
                  <View style={styles.speakerMedallion}>
                    <StoryIcon
                      name="speaker"
                      size={isTablet ? 24 : 20}
                      color="#5C3404"
                    />
                  </View>
                )}

                <View style={styles.promptCopy}>
                  <Text
                    style={[
                      styles.promptEyebrow,
                      isTablet && { fontSize: 13 },
                    ]}
                  >
                    {isHuntMode ? 'WHICH REAL OBJECT?' : 'TAP TO HEAR AGAIN'}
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
                <Text style={styles.feedbackText} numberOfLines={1} adjustsFontSizeToFit>
                  {feedbackText}
                </Text>
              </View>
            )}
          </View>

          {/* Wooden Shape Blocks OR Real-World Shape Hunt Cards */}
          <View
            style={[
              styles.choicesRow,
              isPhoneFourGrid && styles.choicesGridPhone,
              isTablet && { gap: 20 },
            ]}
          >
            {round.choices.map((choice, idx) => (
              <ShapeChoiceCard
                key={`${mode}-${round.target.id}-${choice.shape.id}-${completed}`}
                choice={choice}
                index={idx}
                isHuntMode={isHuntMode}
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
        /* SHAPE BOARD: Interactive 12-Shape Sound Board + Count Corners + Real-World Twin + Mastery Stars! */
        <ScrollView
          style={{ flex: 1, width: '100%' }}
          contentContainerStyle={[
            styles.boardScrollContent,
            isTablet && styles.boardScrollContentTablet,
          ]}
          showsVerticalScrollIndicator={false}
        >
          {/* Upgraded Dual Spotlight Card */}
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
            {/* Left: Big Interactive Geometric Shape (tap to count corners or shine rim!) */}
            <Pressable
              onPress={handleCountCorners}
              accessibilityRole="button"
              accessibilityLabel={`Count ${boardShape.name} corners and hear name`}
              style={styles.spotlightShapeWrap}
            >
              <Animated.View style={{ transform: [{ scale: spotlightScale }] }}>
                <GeometricShapeSvg
                  shapeId={boardShape.id}
                  size={isTablet ? 118 : 88}
                  fill={boardPalette.fill}
                  wink={isCountingCorners || rimGlow}
                  corners={boardShape.corners}
                  litCorners={litCorners}
                  glowRim={rimGlow}
                />
              </Animated.View>
              {boardBurstTick && (
                <View style={styles.burstOverlay} pointerEvents="none">
                  <SnapBurst key={boardBurstTick} size={isTablet ? 126 : 96} />
                </View>
              )}
            </Pressable>

            {/* Center: Shape Name, Clue & Interactive Count-Corners Button */}
            <View style={styles.spotlightCopy}>
              <Pressable
                onPress={() => {
                  soundEngine.unlock();
                  soundEngine.playNote(boardShape.noteFreq);
                  soundEngine.speakWord(boardShape.name);
                }}
                style={styles.spotlightTitleRow}
              >
                <StoryIcon
                  name="speaker"
                  size={isTablet ? 21 : 17}
                  color={boardPalette.border}
                />
                <Text
                  style={[
                    styles.spotlightName,
                    { color: boardPalette.border },
                    isTablet && { fontSize: 32 },
                  ]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                >
                  {boardShape.name}
                </Text>
                {isShapeMastered(mastery, boardShape.id) && (
                  <StarIcon size={isTablet ? 22 : 18} filled />
                )}
              </Pressable>

              <Text
                style={[styles.spotlightClue, isTablet && { fontSize: 16.5 }]}
                numberOfLines={2}
              >
                {boardShape.clue}
              </Text>

              <TactileButton
                onPress={handleCountCorners}
                accessibilityLabel={
                  boardShape.corners
                    ? `Count all ${boardShape.corners.length} corners of ${boardShape.name}`
                    : `Trace ${boardShape.name} outline`
                }
                style={{ alignSelf: 'flex-start', marginTop: 4 }}
              >
                <View
                  style={[
                    styles.countCornersBtn,
                    (isCountingCorners || rimGlow) && styles.countCornersBtnActive,
                  ]}
                >
                  <StoryIcon name="sparkle" size={13} color={COLORS.woodDark} />
                  <Text style={styles.countCornersBtnText}>
                    {boardShape.corners
                      ? isCountingCorners
                        ? `Counting... ${litCorners}/${boardShape.corners.length}`
                        : `Count ${boardShape.corners.length} ${
                            boardShape.id === 'star' ? 'Points' : 'Corners'
                          }!`
                      : 'Trace Shape!'}
                  </Text>
                </View>
              </TactileButton>
            </View>

            {/* Right: Real-World Twin Mini-Card (tap to reveal golden geometric outline!) */}
            <Pressable
              onPress={handleTapRealTwin}
              accessibilityRole="button"
              accessibilityLabel={`See ${boardShape.realThing} shape outline`}
              style={[
                styles.realTwinCard,
                { borderColor: boardPalette.border },
                isTablet && styles.realTwinCardTablet,
              ]}
            >
              <RealWorldShapeSvg
                shapeId={boardShape.id}
                size={isTablet ? 70 : 54}
                showOutlineReveal={realOutlineReveal}
              />
              <Text
                style={[styles.realTwinLabel, isTablet && { fontSize: 12 }]}
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                {boardShape.realThing}
              </Text>
            </Pressable>
          </View>

          {/* 12-Shape Wooden Tile Grid with Persistent Gold Mastery Stars */}
          <View style={[styles.boardGrid, isTablet && { gap: 14 }]}>
            {SHAPE_POOL.map((shape) => {
              const pal = BLOCK_PALETTES[shape.defaultPaletteIdx];
              const isSelected = boardShape.id === shape.id;
              const mastered = isShapeMastered(mastery, shape.id);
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
                  accessibilityLabel={`Tap ${shape.name}${mastered ? ', mastered' : ''}`}
                  style={[
                    styles.boardTile,
                    {
                      width: tileW,
                      backgroundColor: pal.lightBg,
                      borderColor: isSelected ? COLORS.woodDark : pal.border,
                    },
                    isSelected && styles.boardTileActive,
                    Platform.OS === 'web'
                      ? ({ cursor: 'pointer' } as unknown as object)
                      : null,
                  ]}
                >
                  {mastered && (
                    <View style={styles.masteryBadgeCorner} pointerEvents="none">
                      <StarIcon size={isTablet ? 18 : 15} filled />
                    </View>
                  )}
                  <GeometricShapeSvg
                    shapeId={shape.id}
                    size={isTablet ? 64 : 52}
                    fill={pal.fill}
                    wink={isSelected}
                  />
                  <Text
                    style={[
                      styles.boardTileName,
                      { color: pal.border },
                      isTablet && { fontSize: 15.5 },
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
        onPlayAgain={() =>
          resetQuiz(difficulty, mode === 'hunt' ? 'hunt' : 'play')
        }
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
    paddingHorizontal: 8,
    zIndex: 20,
  },
  modePillBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255, 249, 234, 0.94)',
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
  modePillBarPhone: {
    gap: 3,
    padding: 3,
  },
  modeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
  },
  modeBtnPhone: {
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6.5,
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
  modeBtnTextPhone: {
    fontSize: 12,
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
    gap: 8,
    width: '100%',
  },
  promptCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    backgroundColor: 'rgba(255, 250, 238, 0.96)',
    borderRadius: 24,
    borderWidth: 3.5,
    borderColor: COLORS.woodDark,
    borderBottomWidth: 7,
    paddingVertical: 9,
    paddingHorizontal: 11,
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
    width: 48,
    height: 48,
    borderRadius: 15,
    backgroundColor: '#FFF5D6',
    borderWidth: 2,
    borderColor: '#D6AE5E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  speakerMedallion: {
    width: 42,
    height: 42,
    borderRadius: 21,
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
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.7,
    color: '#9A6826',
  },
  promptTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: COLORS.woodDark,
  },
  feedbackSlot: {
    minHeight: 34,
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  feedbackPill: {
    backgroundColor: 'rgba(255, 249, 232, 0.94)',
    borderRadius: 999,
    borderWidth: 2,
    borderColor: '#C59A5E',
    paddingHorizontal: 14,
    paddingVertical: 6,
    maxWidth: '96%',
  },
  feedbackPillWin: {
    backgroundColor: '#FFF0B8',
    borderColor: '#C68A18',
  },
  feedbackText: {
    fontSize: 14,
    fontWeight: '900',
    color: COLORS.woodDark,
    textAlign: 'center',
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
    fontSize: 15,
    fontWeight: '900',
    marginTop: 2,
    textAlign: 'center',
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
    gap: 12,
  },
  boardScrollContentTablet: {
    maxWidth: 920,
    paddingHorizontal: 28,
    gap: 16,
  },
  spotlightCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 26,
    borderWidth: 4,
    borderBottomWidth: 8,
    paddingVertical: 12,
    paddingHorizontal: 12,
    shadowColor: '#4A3525',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 6,
  },
  spotlightCardTablet: {
    borderRadius: 34,
    paddingVertical: 16,
    paddingHorizontal: 22,
    gap: 20,
  },
  spotlightShapeWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  spotlightCopy: {
    flex: 1,
    gap: 3,
  },
  spotlightTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  spotlightName: {
    fontSize: 24,
    fontWeight: '900',
    flexShrink: 1,
  },
  spotlightClue: {
    fontSize: 13.5,
    fontWeight: '800',
    color: COLORS.woodDark,
  },
  countCornersBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#F7CE52',
    borderRadius: 999,
    borderWidth: 2,
    borderColor: COLORS.woodDark,
    borderBottomWidth: 4,
    paddingHorizontal: 11,
    paddingVertical: 5,
  },
  countCornersBtnActive: {
    backgroundColor: '#FFE88A',
  },
  countCornersBtnText: {
    fontSize: 11.5,
    fontWeight: '900',
    color: COLORS.woodDark,
  },
  realTwinCard: {
    width: 78,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    backgroundColor: '#FFFDF6',
    borderRadius: 18,
    borderWidth: 2.5,
    paddingVertical: 6,
    paddingHorizontal: 4,
    shadowColor: '#4A3525',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 5,
    elevation: 3,
  },
  realTwinCardTablet: {
    width: 106,
    borderRadius: 22,
    paddingVertical: 8,
    paddingHorizontal: 6,
  },
  realTwinLabel: {
    fontSize: 10,
    fontWeight: '900',
    color: COLORS.woodDark,
    textAlign: 'center',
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
    paddingVertical: 9,
    paddingHorizontal: 6,
    position: 'relative',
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
  masteryBadgeCorner: {
    position: 'absolute',
    top: 5,
    right: 5,
    zIndex: 6,
  },
  boardTileName: {
    fontSize: 13.5,
    fontWeight: '900',
    textAlign: 'center',
  },
});
