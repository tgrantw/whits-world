import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Image,
  ImageSourcePropType,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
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
import { StarIcon } from '../components/JungleArt';
import { SnapBurst } from '../components/SnapBurst';
import {
  ExhibitAnimalKind,
  ZooExhibitAnimalSvg,
} from '../components/ZooExhibitAnimals';
import { useApp } from '../context/AppContext';
import { useResponsive } from '../hooks/useResponsive';
import { soundEngine } from '../services/sound';
import { COLORS, Difficulty, getAnimalDisplayName } from '../theme';
import { makeInstantTapProps } from '../utils/webTouch';

interface NurserySet {
  backdrop: ImageSourcePropType;
  animals: ExhibitAnimalKind[];
  cushionBorder: string[];
}

const NURSERY_SETS: NurserySet[] = [
  {
    backdrop: STORYBOOK_ASSETS.bgSavanna,
    animals: ['elephant', 'giraffe', 'lion', 'zebra'],
    cushionBorder: ['#4D8EB5', '#C68A2E', '#D17838', '#7B679E'],
  },
  {
    backdrop: STORYBOOK_ASSETS.bgClearing,
    animals: ['gorilla', 'monkey', 'toucan', 'frog'],
    cushionBorder: ['#5A8B46', '#B36F2E', '#D19324', '#4B9650'],
  },
  {
    backdrop: STORYBOOK_ASSETS.bgSanctuary,
    animals: ['panda', 'hippo', 'tiger', 'flamingo'],
    cushionBorder: ['#4C8A56', '#8464B0', '#C97030', '#C95884'],
  },
  {
    backdrop: STORYBOOK_ASSETS.bgAquarium,
    animals: ['whale', 'turtle', 'octopus', 'clownfish'],
    cushionBorder: ['#2E7EA8', '#3F966D', '#8C5DB5', '#D46B38'],
  },
  {
    backdrop: STORYBOOK_ASSETS.bgArctic,
    animals: ['polarbear', 'penguin', 'seal', 'puffin'],
    cushionBorder: ['#4C88B0', '#3E6E9E', '#5E8A9E', '#C46C3C'],
  },
  {
    backdrop: STORYBOOK_ASSETS.bgFarm,
    animals: ['cow', 'pig', 'duck', 'sheep'],
    cushionBorder: ['#8A5B32', '#C96588', '#C99622', '#6B8C52'],
  },
];

// Animals with dedicated studio "Baby <X>" and "Mama and Baby <X>" ElevenLabs clips
const MAMA_BABY_VOICE_SET = new Set<ExhibitAnimalKind>([
  'elephant',
  'flamingo',
  'giraffe',
  'gorilla',
  'hippo',
  'lion',
  'monkey',
  'panda',
  'tiger',
  'turtle',
  'whale',
  'zebra',
]);

const HeartSvg: React.FC<{ size: number }> = ({ size }) => (
  <Svg width={size} height={size} viewBox="0 0 40 40">
    <Path
      d="M 20 35 C 18 33 5 24 5 14 C 5 8.5 9.5 5 14.5 5 C 17.5 5 19.3 6.8 20 8.5 C 20.7 6.8 22.5 5 25.5 5 C 30.5 5 35 8.5 35 14 C 35 24 22 33 20 35 Z"
      fill="#FF5C8D"
      stroke="#9E1E4A"
      strokeWidth="2.8"
      strokeLinejoin="round"
    />
    <Path
      d="M 11 13 C 11 10.5 13 9 15 9"
      stroke="#FFD6E4"
      strokeWidth="2.5"
      strokeLinecap="round"
      fill="none"
    />
  </Svg>
);

/** Adorable little nursery heart bib badge so Baby vs. Mama is unmistakable at a glance */
const BabyBibBadgeSvg: React.FC<{ size: number }> = ({ size }) => (
  <Svg width={size} height={Math.round(size * 0.78)} viewBox="0 0 44 34">
    <Path
      d="M 8 6 Q 22 14 36 6 C 40 16 34 30 22 31 C 10 30 4 16 8 6 Z"
      fill="#FFFDF7"
      stroke="#5E4028"
      strokeWidth="2.6"
      strokeLinejoin="round"
    />
    <Path
      d="M 22 25 C 21 24 14 19 14 14.5 C 14 12 16 10.5 18.2 10.5 C 19.8 10.5 21 11.4 22 12.6 C 23 11.4 24.2 10.5 25.8 10.5 C 28 10.5 30 12 30 14.5 C 30 19 23 24 22 25 Z"
      fill="#FF6699"
    />
  </Svg>
);

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const SnuggleHeartPop: React.FC<{ size: number }> = ({ size }) => {
  const scale = useRef(new Animated.Value(0.3)).current;
  useEffect(() => {
    Animated.spring(scale, {
      toValue: 1,
      friction: 4,
      tension: 150,
      useNativeDriver: true,
    }).start();
  }, [scale]);
  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <HeartSvg size={size} />
    </Animated.View>
  );
};

/**
 * Mama & Baby Zoo Nursery (Full Zoo Pack):
 * Reunite tiny baby zoo animals (wearing adorable heart bibs!) with their smiling Mamas
 * across all 6 watercolor storybook habitats and all 24 zoo animals!
 */
export const BabyMatchGame: React.FC = () => {
  const { addStar, collectSticker, goHome, getSavedDifficulty } = useApp();
  const { isTablet, isTabletLandscape } = useResponsive();

  const [difficulty, setDifficulty] = useState<Difficulty>(() =>
    getSavedDifficulty('baby-match')
  );
  const [setIdx, setSetIdx] = useState(0);
  const [matched, setMatched] = useState<ExhibitAnimalKind[]>([]);
  const [burstMap, setBurstMap] = useState<Record<string, number>>({});
  const [babyOrder, setBabyOrder] = useState<ExhibitAnimalKind[]>(() => {
    const d = getSavedDifficulty('baby-match');
    const cnt = d === 1 ? 2 : d === 2 ? 3 : 4;
    return shuffle(NURSERY_SETS[0].animals.slice(0, cnt));
  });
  const [selectedBaby, setSelectedBaby] = useState<ExhibitAnimalKind | null>(null);
  const [hoveredMama, setHoveredMama] = useState<ExhibitAnimalKind | null>(null);
  const [hintMama, setHintMama] = useState<ExhibitAnimalKind | null>(null);
  const [won, setWon] = useState(false);

  const mamaRefs = useRef<Record<string, MeasurableNode>>({});
  const hintTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (hintTimerRef.current) clearTimeout(hintTimerRef.current);
    };
  }, []);

  const currentSet = NURSERY_SETS[setIdx % NURSERY_SETS.length];
  const pairCount = difficulty === 1 ? 2 : difficulty === 2 ? 3 : 4;
  const activeAnimals = currentSet.animals.slice(0, pairCount);
  const hitPadding = isTablet ? 74 : 54;

  const loadSet = useCallback(
    (nextIdx: number, nextDiff: Difficulty = difficulty) => {
      if (hintTimerRef.current) clearTimeout(hintTimerRef.current);
      const nextSet = NURSERY_SETS[nextIdx % NURSERY_SETS.length];
      const cnt = nextDiff === 1 ? 2 : nextDiff === 2 ? 3 : 4;
      setSetIdx(nextIdx);
      setMatched([]);
      setBurstMap({});
      setBabyOrder(shuffle(nextSet.animals.slice(0, cnt)));
      setSelectedBaby(null);
      setHoveredMama(null);
      setHintMama(null);
      setWon(false);
    },
    [difficulty]
  );

  const handleDifficultyChange = useCallback(
    (nextDiff: Difficulty) => {
      setDifficulty(nextDiff);
      loadSet(setIdx, nextDiff);
    },
    [setIdx, loadSet]
  );

  useEffect(() => {
    if (matched.length === activeAnimals.length && activeAnimals.length > 0) {
      const t = setTimeout(() => {
        soundEngine.playWin();
        addStar(1);
        setWon(true);
      }, 1450);
      return () => clearTimeout(t);
    }
  }, [matched.length, activeAnimals.length, addStar]);

  const speakReunion = useCallback((animal: ExhibitAnimalKind) => {
    const displayName = getAnimalDisplayName(animal);
    if (MAMA_BABY_VOICE_SET.has(animal)) {
      soundEngine.speakWord(`Mama and Baby ${displayName}!`);
    } else {
      soundEngine.speakWord(`Yes! ${displayName}!`);
    }
  }, []);

  const reuniteBaby = useCallback(
    (animal: ExhibitAnimalKind) => {
      soundEngine.playMatch();
      soundEngine.playAnimalSound(animal);
      speakReunion(animal);
      collectSticker(animal);
      setSelectedBaby(null);
      setHoveredMama(null);
      setHintMama(null);
      setBurstMap((prev) => ({ ...prev, [animal]: Date.now() }));
      setMatched((prev) => (prev.includes(animal) ? prev : [...prev, animal]));
    },
    [collectSticker, speakReunion]
  );

  const handleDragMove = useCallback(
    async (animal: ExhibitAnimalKind, attempt: DropAttempt) => {
      const rect = await measureNodeRect(mamaRefs.current[animal]);
      if (
        rect &&
        (isPointNearRect(
          { x: attempt.fingerX, y: attempt.fingerY },
          rect,
          hitPadding
        ) ||
          isPointNearRect(
            { x: attempt.pieceCenterX, y: attempt.pieceCenterY },
            rect,
            hitPadding
          ))
      ) {
        setHoveredMama(animal);
      } else {
        setHoveredMama((prev) => (prev === animal ? null : prev));
      }
    },
    [hitPadding]
  );

  const handleDrop = useCallback(
    async (animal: ExhibitAnimalKind, attempt: DropAttempt): Promise<boolean> => {
      setHoveredMama(null);
      setSelectedBaby(null);
      const rect = await measureNodeRect(mamaRefs.current[animal]);
      if (!rect) return false;
      const hit =
        isPointNearRect(
          { x: attempt.fingerX, y: attempt.fingerY },
          rect,
          hitPadding
        ) ||
        isPointNearRect(
          { x: attempt.pieceCenterX, y: attempt.pieceCenterY },
          rect,
          hitPadding
        );
      if (hit) {
        reuniteBaby(animal);
        return true;
      }
      return false;
    },
    [hitPadding, reuniteBaby]
  );

  const handleBabyTap = useCallback(
    (animal: ExhibitAnimalKind) => {
      soundEngine.unlock();
      if (selectedBaby === animal) {
        setSelectedBaby(null);
        setHintMama(null);
        if (hintTimerRef.current) clearTimeout(hintTimerRef.current);
        return;
      }
      const displayName = getAnimalDisplayName(animal);
      if (MAMA_BABY_VOICE_SET.has(animal)) {
        soundEngine.speakWord(`Baby ${displayName}!`);
      } else {
        soundEngine.playAnimalSound(animal);
        soundEngine.speakWord(`${displayName}!`);
      }
      setSelectedBaby(animal);
      if (difficulty <= 2) {
        setHintMama(animal);
        if (hintTimerRef.current) clearTimeout(hintTimerRef.current);
        hintTimerRef.current = setTimeout(() => {
          setHintMama((prev) => (prev === animal ? null : prev));
        }, 1100);
      }
    },
    [difficulty, selectedBaby]
  );

  const handleMamaTap = useCallback(
    (animal: ExhibitAnimalKind) => {
      soundEngine.unlock();
      if (matched.includes(animal)) {
        soundEngine.playAnimalSound(animal);
        speakReunion(animal);
        setBurstMap((prev) => ({ ...prev, [animal]: Date.now() }));
        return;
      }
      if (selectedBaby === animal) {
        reuniteBaby(animal);
      } else if (selectedBaby) {
        soundEngine.playGentleBounce();
        setHintMama(selectedBaby);
        if (hintTimerRef.current) clearTimeout(hintTimerRef.current);
        hintTimerRef.current = setTimeout(() => {
          setHintMama((prev) => (prev === selectedBaby ? null : prev));
        }, 900);
      } else {
        soundEngine.playAnimalSound(animal);
        soundEngine.speakWord(getAnimalDisplayName(animal));
      }
    },
    [matched, selectedBaby, reuniteBaby, speakReunion]
  );

  const isThree = pairCount === 3;
  const isFour = pairCount === 4;
  const isPhoneFourGrid = isFour && !isTablet;
  const isPhoneThree = isThree && !isTablet;

  const mamaSize = isFour
    ? isTabletLandscape
      ? 122
      : isTablet
      ? 110
      : 86
    : isPhoneThree
    ? 74
    : isTabletLandscape
    ? 148
    : isTablet
    ? 136
    : 102;
  const babySize = isPhoneFourGrid
    ? 54
    : isPhoneThree
    ? 48
    : Math.round(mamaSize * 0.64);
  const babyTrayTile = isPhoneFourGrid
    ? babySize + 14
    : babySize + (isTablet ? 26 : 16);
  const bibSize = Math.max(18, Math.round(babySize * 0.36));

  return (
    <View style={styles.container}>
      {/* Full-bleed hand-painted watercolor world backdrop */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Image
          source={currentSet.backdrop}
          style={{ width: '100%', height: '100%' }}
          resizeMode="cover"
        />
        <View style={styles.backdropVeil} />
      </View>

      <GameHeader
        totalSteps={activeAnimals.length}
        completedSteps={matched.length}
        difficulty={difficulty}
        onDifficultyChange={handleDifficultyChange}
      />

      <View
        style={[
          styles.playArea,
          isTabletLandscape
            ? styles.playAreaLandscape
            : isTablet
            ? styles.playAreaTablet
            : null,
        ]}
      >
        {/* Warm Storybook Nursery Pillows */}
        <View
          style={[
            styles.nurseryRow,
            isTablet && { gap: 18 },
            isPhoneThree && { gap: 7 },
            isPhoneFourGrid && styles.nurseryGridPhone,
          ]}
        >
          {activeAnimals.map((animal, idx) => {
            const isReunited = matched.includes(animal);
            const isGlow =
              hoveredMama === animal ||
              hintMama === animal ||
              (selectedBaby === animal && difficulty <= 2);
            const mamaTap = makeInstantTapProps(() => handleMamaTap(animal));
            const borderAccent =
              currentSet.cushionBorder[idx % currentSet.cushionBorder.length];

            return (
              <Pressable
                key={animal}
                onPress={mamaTap.onPress}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel={`Mama ${getAnimalDisplayName(animal)}`}
                style={[
                  isPhoneFourGrid ? styles.mamaCellPhoneGrid : { flex: 1 },
                  mamaTap.webStyle,
                ]}
                {...mamaTap.webProps}
              >
                <View
                  ref={(node) => {
                    mamaRefs.current[animal] = node;
                  }}
                  pointerEvents="none"
                  style={[
                    styles.mamaCushion,
                    isPhoneFourGrid && styles.mamaCushionPhoneGrid,
                    isPhoneThree && styles.mamaCushionPhoneThree,
                    {
                      borderColor: borderAccent,
                      borderRadius: isTablet ? 34 : 24,
                    },
                    isGlow && styles.mamaCushionGlow,
                    isReunited && styles.mamaCushionReunited,
                  ]}
                >
                  <View style={styles.mamaPairRow}>
                    <AnimatedZooAnimal
                      state={isReunited ? 'celebrate' : 'idle'}
                      size={mamaSize}
                      seed={idx + 1}
                      weight={getAnimalWeight(animal)}
                      silentTap
                    >
                      <ZooExhibitAnimalSvg animal={animal} size={mamaSize} />
                    </AnimatedZooAnimal>
                    {isReunited && (
                      <View
                        style={[
                          styles.snuggledBaby,
                          isPhoneFourGrid && { marginLeft: -18 },
                          isPhoneThree && { marginLeft: -22 },
                        ]}
                      >
                        <AnimatedZooAnimal
                          state="celebrate"
                          size={Math.round(babySize * 0.9)}
                          seed={idx + 9}
                          weight="light"
                          silentTap
                        >
                          <View style={styles.babyPieceWrap}>
                            <ZooExhibitAnimalSvg
                              animal={animal}
                              size={Math.round(babySize * 0.9)}
                            />
                            <View style={styles.snuggledBib} pointerEvents="none">
                              <BabyBibBadgeSvg size={Math.round(bibSize * 0.84)} />
                            </View>
                          </View>
                        </AnimatedZooAnimal>
                      </View>
                    )}
                  </View>

                  {burstMap[animal] && (
                    <View style={styles.burstOverlay} pointerEvents="none">
                      <SnapBurst
                        key={burstMap[animal]}
                        size={isTablet ? 132 : 98}
                      />
                    </View>
                  )}

                  {isReunited && (
                    <View style={styles.heartBadge} pointerEvents="none">
                      <SnuggleHeartPop size={isTablet ? 34 : 26} />
                    </View>
                  )}
                  {isReunited && (
                    <View style={styles.starCorner} pointerEvents="none">
                      <StarIcon size={isTablet ? 24 : 18} color="#F4C542" />
                    </View>
                  )}
                </View>
              </Pressable>
            );
          })}
        </View>

        {/* Warm Curved Wooden Nursery Shelf — babies wear adorable heart bibs! */}
        <View
          style={[
            styles.babyDock,
            isTablet && styles.babyDockTablet,
          ]}
        >
          {babyOrder.map((animal, idx) => {
            const isReunited = matched.includes(animal);
            const isSelected = selectedBaby === animal;
            return (
              <View
                key={`${setIdx}-${difficulty}-${animal}`}
                style={[
                  styles.traySlot,
                  { width: babyTrayTile, height: babyTrayTile },
                ]}
              >
                {!isReunited && (
                  <DraggablePiece
                    selected={isSelected}
                    onDragMove={(a) => handleDragMove(animal, a)}
                    onDrop={(a) => handleDrop(animal, a)}
                    onTap={() => handleBabyTap(animal)}
                  >
                    <AnimatedZooAnimal
                      state="idle"
                      size={babySize}
                      seed={idx + 15}
                      weight="light"
                      silentTap
                    >
                      <View style={styles.babyPieceWrap}>
                        <ZooExhibitAnimalSvg
                          animal={animal}
                          size={babySize}
                          stickerRim
                          highlighted={isSelected}
                        />
                        <View style={styles.babyBibOverlay} pointerEvents="none">
                          <BabyBibBadgeSvg size={bibSize} />
                        </View>
                      </View>
                    </AnimatedZooAnimal>
                  </DraggablePiece>
                )}
              </View>
            );
          })}
        </View>
      </View>

      <CelebrationOverlay
        visible={won}
        onPlayAgain={() => loadSet(setIdx + 1)}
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
    backgroundColor: 'rgba(255, 250, 236, 0.22)',
  },
  playArea: {
    flex: 1,
    width: '100%',
    maxWidth: 540,
    alignSelf: 'center',
    justifyContent: 'space-evenly',
    paddingHorizontal: 14,
    paddingBottom: 18,
    overflow: 'visible',
  },
  playAreaTablet: {
    maxWidth: 820,
    paddingHorizontal: 26,
    paddingBottom: 24,
  },
  playAreaLandscape: {
    maxWidth: 1020,
    paddingHorizontal: 28,
    paddingBottom: 20,
  },
  nurseryRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    justifyContent: 'space-around',
    gap: 10,
    zIndex: 10,
  },
  nurseryGridPhone: {
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 10,
    columnGap: 10,
  },
  mamaCellPhoneGrid: {
    width: '48.2%',
  },
  mamaCushion: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 250, 238, 0.92)',
    paddingVertical: 16,
    paddingHorizontal: 6,
    borderWidth: 3.5,
    borderBottomWidth: 7,
    position: 'relative',
    minHeight: 152,
    shadowColor: '#4A3525',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 10,
    elevation: 5,
  },
  mamaCushionPhoneGrid: {
    minHeight: 122,
    paddingVertical: 10,
    paddingHorizontal: 4,
  },
  mamaCushionPhoneThree: {
    minHeight: 132,
    paddingVertical: 12,
    paddingHorizontal: 2,
  },
  mamaCushionGlow: {
    borderColor: COLORS.sunGold,
    backgroundColor: '#FFF5C2',
    transform: [{ scale: 1.05 }],
  },
  mamaCushionReunited: {
    borderColor: COLORS.hibiscus,
    backgroundColor: '#FFF8F2',
    borderWidth: 4,
  },
  mamaPairRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  snuggledBaby: {
    marginLeft: -22,
    marginBottom: -4,
    position: 'relative',
    alignItems: 'center',
  },
  snuggledBib: {
    position: 'absolute',
    bottom: 4,
  },
  burstOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 20,
  },
  heartBadge: {
    position: 'absolute',
    top: -12,
    alignSelf: 'center',
  },
  starCorner: {
    position: 'absolute',
    top: 6,
    right: 6,
  },
  babyDock: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-evenly',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(232, 193, 134, 0.94)',
    borderRadius: 40,
    borderWidth: 3.5,
    borderColor: COLORS.woodBorder,
    borderBottomWidth: 8,
    paddingVertical: 12,
    paddingHorizontal: 10,
    minHeight: 112,
    zIndex: 50,
    overflow: 'visible',
    shadowColor: '#4A3525',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.22,
    shadowRadius: 12,
    elevation: 6,
  },
  babyDockTablet: {
    borderRadius: 46,
    paddingVertical: 18,
    paddingHorizontal: 22,
    minHeight: 150,
  },
  traySlot: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },
  babyPieceWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  babyBibOverlay: {
    position: 'absolute',
    bottom: 2,
  },
});
