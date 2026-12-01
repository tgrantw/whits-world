import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Image,
  ImageSourcePropType,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { STORYBOOK_ASSETS } from '../assets/assetMap';
import {
  AnimatedZooAnimal,
  getAnimalWeight,
} from '../components/AnimatedZooAnimal';
import { CelebrationOverlay } from '../components/CelebrationOverlay';
import { GameHeader } from '../components/GameHeader';
import { StarIcon } from '../components/JungleArt';
import { SnapBurst } from '../components/SnapBurst';
import { getZooAnimalBackdrop, ZooAnimalKind } from '../components/ZooAnimalsArt';
import { ZooExhibitAnimalSvg } from '../components/ZooExhibitAnimals';
import { useApp } from '../context/AppContext';
import { useResponsive } from '../hooks/useResponsive';
import { soundEngine } from '../services/sound';
import { COLORS, Difficulty, getAnimalDisplayName } from '../theme';
import { makeInstantTapProps } from '../utils/webTouch';

interface PeekCard {
  uid: string;
  animal: ZooAnimalKind;
}

interface PeekRoundPool {
  animals: ZooAnimalKind[];
  backdrop: ImageSourcePropType;
}

const ANIMAL_POOLS: PeekRoundPool[] = [
  {
    animals: ['monkey', 'toucan', 'gorilla', 'frog'],
    backdrop: STORYBOOK_ASSETS.bgClearing,
  },
  {
    animals: ['penguin', 'polarbear', 'seal', 'puffin'],
    backdrop: STORYBOOK_ASSETS.bgArctic,
  },
  {
    animals: ['cow', 'pig', 'duck', 'sheep'],
    backdrop: STORYBOOK_ASSETS.bgFarm,
  },
  {
    animals: ['giraffe', 'elephant', 'zebra', 'lion'],
    backdrop: STORYBOOK_ASSETS.bgSavanna,
  },
  {
    animals: ['panda', 'hippo', 'tiger', 'flamingo'],
    backdrop: STORYBOOK_ASSETS.bgSanctuary,
  },
  {
    animals: ['whale', 'turtle', 'octopus', 'clownfish'],
    backdrop: STORYBOOK_ASSETS.bgAquarium,
  },
];

function getRoundPool(roundIdx: number): PeekRoundPool {
  return ANIMAL_POOLS[roundIdx % ANIMAL_POOLS.length];
}

function getRoundAnimals(roundIdx: number, difficulty: Difficulty): ZooAnimalKind[] {
  const pool = getRoundPool(roundIdx).animals;
  const pairCount = difficulty === 1 ? 2 : difficulty === 2 ? 3 : 4;
  return pool.slice(0, pairCount);
}

function createDeck(animals: ZooAnimalKind[]): PeekCard[] {
  const deck: PeekCard[] = [];
  animals.forEach((animal) => {
    deck.push({ uid: `${animal}-a`, animal });
    deck.push({ uid: `${animal}-b`, animal });
  });
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

interface BushCardProps {
  card: PeekCard;
  seed: number;
  size: number;
  isRevealed: boolean;
  isMatched: boolean;
  isCelebratingPair: boolean;
  onPress: () => void;
}

const BushCard: React.FC<BushCardProps> = React.memo(({
  card,
  seed,
  size,
  isRevealed,
  isMatched,
  isCelebratingPair,
  onPress,
}) => {
  const rustleAnim = useRef(new Animated.Value(0)).current;
  const popScale = useRef(new Animated.Value(1)).current;

  const triggerBounce = useCallback(() => {
    popScale.setValue(0.9);
    Animated.spring(popScale, {
      toValue: 1,
      friction: 4.5,
      tension: 190,
      useNativeDriver: true,
    }).start();
  }, [popScale]);

  useEffect(() => {
    if (isRevealed) {
      popScale.setValue(0.84);
      Animated.spring(popScale, {
        toValue: 1,
        friction: 4.8,
        tension: 175,
        useNativeDriver: true,
      }).start();
    } else {
      Animated.sequence([
        Animated.timing(rustleAnim, {
          toValue: 1,
          duration: 90,
          useNativeDriver: true,
        }),
        Animated.timing(rustleAnim, {
          toValue: -1,
          duration: 90,
          useNativeDriver: true,
        }),
        Animated.timing(rustleAnim, {
          toValue: 0,
          duration: 90,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [isRevealed, popScale, rustleAnim]);

  const rotate = rustleAnim.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: ['-4deg', '0deg', '4deg'],
  });

  const radius = size >= 150 ? 28 : size >= 115 ? 24 : 20;
  const innerRadius = Math.max(10, radius - 4);
  const innerSize = size - 10;
  // Generous inset margin keeps every animal (including tall giraffes & celebrating toucans)
  // comfortably framed inside the wooden card borders even at the peak of their hop!
  const animalSize = Math.round(innerSize * 0.7);
  const outerHaloSize = Math.round(innerSize * 0.92);
  const innerHaloSize = Math.round(innerSize * 0.74);

  const handleActivate = useCallback(() => {
    if (isMatched) {
      triggerBounce();
    }
    onPress();
  }, [isMatched, onPress, triggerBounce]);

  const tap = makeInstantTapProps(handleActivate);

  return (
    <Pressable
      onPress={tap.onPress}
      hitSlop={10}
      accessibilityRole="button"
      accessibilityLabel={
        isRevealed ? `Zoo animal ${card.animal}` : 'Rustling jungle bush'
      }
      style={[{ width: size, height: size }, tap.webStyle]}
      {...tap.webProps}
    >
      {/* Whole wooden storybook card scales & rustles cleanly together as one physical tile */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.cardBase,
          {
            width: size,
            height: size,
            borderRadius: radius,
            transform: [{ scale: popScale }, { rotate }],
          },
          isRevealed ? styles.cardRevealed : styles.cardBush,
          isMatched && styles.cardMatched,
        ]}
      >
        {/* Strictly clipped inner card viewport guarantees zero square corners ever poke past borders */}
        <View style={[styles.cardInnerClip, { borderRadius: innerRadius }]}>
          {isRevealed ? (
            <>
              {/* Stationary watercolor habitat backdrop fills the rounded card cleanly */}
              <Image
                source={getZooAnimalBackdrop(card.animal)}
                style={styles.revealedHabitatBg}
                resizeMode="cover"
              />
              {/* Soft feathered warm parchment glow behind the animal for gentle storybook contrast */}
              <View
                style={[
                  styles.animalSpotlightOuter,
                  {
                    width: outerHaloSize,
                    height: outerHaloSize,
                    borderRadius: outerHaloSize / 2,
                  },
                ]}
              />
              <View
                style={[
                  styles.animalSpotlightInner,
                  {
                    width: innerHaloSize,
                    height: innerHaloSize,
                    borderRadius: innerHaloSize / 2,
                  },
                ]}
              />
              {/* Living animated animal sits comfortably centered inside the card frame */}
              <View style={{ paddingTop: Math.round(innerSize * 0.06) }}>
                <AnimatedZooAnimal
                  state={isCelebratingPair ? 'celebrate' : 'idle'}
                  size={animalSize}
                  seed={seed}
                  weight={getAnimalWeight(card.animal)}
                >
                  <ZooExhibitAnimalSvg animal={card.animal} size={animalSize} />
                </AnimatedZooAnimal>
              </View>
              {isMatched && (
                <View style={styles.matchStarPill}>
                  <StarIcon size={size >= 150 ? 20 : 14} />
                </View>
              )}
            </>
          ) : (
            <>
              {/* Full-bleed warm watercolor storybook jungle bush artwork matching Whit's World */}
              <Image
                source={STORYBOOK_ASSETS.peekabooBush}
                style={styles.bushCoverImg}
                resizeMode="cover"
              />
              <View style={styles.cardTopSheen} />
            </>
          )}
        </View>
      </Animated.View>
      {isMatched && (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <SnapBurst size={Math.round(size * 0.9)} />
        </View>
      )}
    </Pressable>
  );
});

/**
 * Jungle Bush Peek-a-Boo (Paid Tier):
 * Frameless rustling jungle bushes set directly in the full-bleed meadow!
 * - Instant 0ms `touchstart` flipping on tablets (zero dropped taps from wiggle or palm rest)
 * - Fast toddler-friendly mismatch skip: tapping a new bush while two non-matching cards are open
 *   immediately flips the mismatch closed and reveals the newly tapped bush!
 * - Defaults to Medium (2 — 3x2) with labeled Easy | Med | Hard toggle.
 */
export const AnimalPeekabooGame: React.FC = () => {
  const { addStar, collectSticker, goHome, getSavedDifficulty } = useApp();
  const { isTablet, isTabletLandscape, width, height } = useResponsive();

  const [difficulty, setDifficulty] = useState<Difficulty>(() =>
    getSavedDifficulty('animal-peekaboo')
  );
  const [roundIdx, setRoundIdx] = useState(0);
  const [deck, setDeck] = useState<PeekCard[]>(() =>
    createDeck(getRoundAnimals(0, getSavedDifficulty('animal-peekaboo')))
  );
  const [flippedUids, setFlippedUids] = useState<string[]>([]);
  const [matchedAnimals, setMatchedAnimals] = useState<ZooAnimalKind[]>([]);
  const [celebratingAnimal, setCelebratingAnimal] = useState<ZooAnimalKind | null>(
    null
  );
  const [won, setWon] = useState(false);

  // Refs keep rapid two-finger or back-to-back toddler taps 100% consistent without stale closures
  const deckRef = useRef(deck);
  deckRef.current = deck;
  const flippedRef = useRef<string[]>(flippedUids);
  flippedRef.current = flippedUids;
  const matchedRef = useRef<ZooAnimalKind[]>(matchedAnimals);
  matchedRef.current = matchedAnimals;
  const matchLockRef = useRef(false);
  const mismatchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const matchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const celebrateTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearCardTimers = useCallback(() => {
    if (mismatchTimerRef.current) {
      clearTimeout(mismatchTimerRef.current);
      mismatchTimerRef.current = null;
    }
    if (matchTimerRef.current) {
      clearTimeout(matchTimerRef.current);
      matchTimerRef.current = null;
    }
    if (celebrateTimerRef.current) {
      clearTimeout(celebrateTimerRef.current);
      celebrateTimerRef.current = null;
    }
    matchLockRef.current = false;
  }, []);

  useEffect(() => () => clearCardTimers(), [clearCardTimers]);

  const currentPool = getRoundPool(roundIdx);
  const animalsInRound = getRoundAnimals(roundIdx, difficulty);

  const loadRound = useCallback(
    (idx: number, nextDiff: Difficulty = difficulty) => {
      clearCardTimers();
      const animals = getRoundAnimals(idx, nextDiff);
      const nextDeck = createDeck(animals);
      deckRef.current = nextDeck;
      flippedRef.current = [];
      matchedRef.current = [];
      setRoundIdx(idx);
      setDeck(nextDeck);
      setFlippedUids([]);
      setMatchedAnimals([]);
      setCelebratingAnimal(null);
      setWon(false);
    },
    [clearCardTimers, difficulty]
  );

  const handleDifficultyChange = useCallback(
    (nextDiff: Difficulty) => {
      setDifficulty(nextDiff);
      loadRound(roundIdx, nextDiff);
    },
    [roundIdx, loadRound]
  );

  useEffect(() => {
    const t = setTimeout(() => {
      soundEngine.speakWord('Peek-a-boo!');
    }, 240);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (
      matchedAnimals.length === animalsInRound.length &&
      animalsInRound.length > 0
    ) {
      const t = setTimeout(() => {
        soundEngine.playWin();
        addStar(1);
        setWon(true);
      }, 1450);
      return () => clearTimeout(t);
    }
  }, [matchedAnimals.length, animalsInRound.length, addStar]);

  const handleCardPress = useCallback(
    (card: PeekCard) => {
      // Matched card: playful animal sound anytime!
      if (matchedRef.current.includes(card.animal)) {
        soundEngine.unlock();
        soundEngine.playAnimalSound(card.animal);
        soundEngine.speakWord(getAnimalDisplayName(card.animal));
        return;
      }

      // Brief 280ms lock only while a confirmed matching pair is snapping in
      if (matchLockRef.current) return;

      let currentFlipped = flippedRef.current;

      // If 2 non-matching cards are currently waiting to flip back and the child taps
      // a fresh hidden bush, immediately close the old pair and open the new bush!
      if (mismatchTimerRef.current) {
        if (currentFlipped.includes(card.uid)) return;
        clearTimeout(mismatchTimerRef.current);
        mismatchTimerRef.current = null;
        currentFlipped = [];
      }

      if (currentFlipped.includes(card.uid)) return;

      soundEngine.unlock();
      soundEngine.playCardFlip();

      const nextFlipped = [...currentFlipped, card.uid];
      flippedRef.current = nextFlipped;
      setFlippedUids(nextFlipped);

      if (nextFlipped.length === 1) {
        soundEngine.playAnimalSound(card.animal);
        soundEngine.speakWord(getAnimalDisplayName(card.animal));
      }

      if (nextFlipped.length === 2) {
        const first = deckRef.current.find((c) => c.uid === nextFlipped[0]);
        const second = deckRef.current.find((c) => c.uid === nextFlipped[1]);

        if (first && second && first.animal === second.animal) {
          matchLockRef.current = true;
          matchTimerRef.current = setTimeout(() => {
            matchTimerRef.current = null;
            matchLockRef.current = false;
            soundEngine.playMatch();
            soundEngine.playAnimalSound(first.animal);
            soundEngine.speakWord(
              `Peek-a-boo! ${getAnimalDisplayName(first.animal)}!`
            );
            collectSticker(first.animal);
            const nextMatched = matchedRef.current.includes(first.animal)
              ? matchedRef.current
              : [...matchedRef.current, first.animal];
            matchedRef.current = nextMatched;
            flippedRef.current = [];
            setMatchedAnimals(nextMatched);
            setCelebratingAnimal(first.animal);
            setFlippedUids([]);
            if (celebrateTimerRef.current) clearTimeout(celebrateTimerRef.current);
            celebrateTimerRef.current = setTimeout(() => {
              setCelebratingAnimal((prev) =>
                prev === first.animal ? null : prev
              );
            }, 950);
          }, 260);
        } else {
          mismatchTimerRef.current = setTimeout(() => {
            mismatchTimerRef.current = null;
            soundEngine.playGentleBounce();
            flippedRef.current = [];
            setFlippedUids([]);
          }, 950);
        }
      }
    },
    [collectSticker]
  );

  const count = deck.length;
  const cardSize = isTabletLandscape
    ? count === 4
      ? 200
      : count === 6
      ? 180
      : 158
    : isTablet
    ? count === 4
      ? 192
      : count === 6
      ? 168
      : 144
    : count === 4
    ? 148
    : count === 6
    ? width >= 375
      ? 110
      : 100
    : height >= 760
    ? 116
    : 98;

  const gap = isTablet ? (count === 8 ? 20 : 26) : count === 4 ? 16 : 12;
  const cols = count === 4 ? 2 : count === 6 ? 3 : isTablet ? 4 : 2;
  const gridMaxWidth = cardSize * cols + gap * (cols - 1) + 24;

  return (
    <View style={styles.container}>
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Image
          source={currentPool.backdrop}
          style={{ width: '100%', height: '100%' }}
          resizeMode="cover"
        />
      </View>

      <GameHeader
        totalSteps={animalsInRound.length}
        completedSteps={matchedAnimals.length}
        difficulty={difficulty}
        onDifficultyChange={handleDifficultyChange}
      />

      <View
        style={[
          styles.playArea,
          Platform.OS === 'web'
            ? ({ touchAction: 'none', userSelect: 'none' } as unknown as object)
            : null,
        ]}
      >
        <View style={[styles.grid, { gap, maxWidth: gridMaxWidth }]}>
          {deck.map((card, idx) => {
            const isMatched = matchedAnimals.includes(card.animal);
            const isRevealed = isMatched || flippedUids.includes(card.uid);

            return (
              <BushCard
                key={`${roundIdx}-${difficulty}-${card.uid}`}
                card={card}
                seed={idx + 1}
                size={cardSize}
                isRevealed={isRevealed}
                isMatched={isMatched}
                isCelebratingPair={celebratingAnimal === card.animal}
                onPress={() => handleCardPress(card)}
              />
            );
          })}
        </View>
      </View>

      <CelebrationOverlay
        visible={won}
        onPlayAgain={() => loadRound(roundIdx + 1)}
        onHome={goHome}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  playArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
    paddingBottom: 22,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
  },
  cardBase: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3.5,
    borderBottomWidth: 7,
    shadowColor: '#4A3525',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.22,
    shadowRadius: 10,
    elevation: 6,
    position: 'relative',
  },
  cardBush: {
    backgroundColor: '#FAF3DF',
    borderColor: '#6D5233',
  },
  cardRevealed: {
    backgroundColor: COLORS.cream,
    borderColor: COLORS.woodDark,
  },
  cardMatched: {
    borderColor: '#E0A116',
    backgroundColor: '#FFF8D9',
  },
  cardInnerClip: {
    flex: 1,
    width: '100%',
    height: '100%',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  bushCoverImg: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
  },
  revealedHabitatBg: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    opacity: 0.56,
  },
  animalSpotlightOuter: {
    position: 'absolute',
    backgroundColor: 'rgba(255, 251, 240, 0.28)',
  },
  animalSpotlightInner: {
    position: 'absolute',
    backgroundColor: 'rgba(255, 252, 242, 0.48)',
  },
  cardTopSheen: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '18%',
    backgroundColor: 'rgba(255, 252, 242, 0.26)',
  },
  matchStarPill: {
    position: 'absolute',
    top: 5,
    right: 5,
    backgroundColor: 'rgba(255, 251, 236, 0.92)',
    borderRadius: 999,
    padding: 2.5,
    borderWidth: 1.5,
    borderColor: 'rgba(224, 161, 22, 0.55)',
  },
});
