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
import Svg, { Circle, Path, Polygon } from 'react-native-svg';
import { STORYBOOK_ASSETS, STORYBOOK_GAME_ICONS } from '../assets/assetMap';
import { useApp } from '../context/AppContext';
import { useResponsive } from '../hooks/useResponsive';
import { soundEngine } from '../services/sound';
import { COLORS, GAMES, getAnimalDisplayName } from '../theme';
import {
  ADVENTURE_BONUS_TREATS,
  getStorybookById,
  getStoryPageBeat,
  STORY_FINALE_LINE_1,
  STORY_FINALE_LINE_2,
  STORY_FINALE_NARRATION,
  STORYBOOK_CATALOG,
} from '../utils/adventureBuilder';
import { HomeIcon, PlayNextIcon, SoundIcon, StarIcon } from './JungleArt';
import { SnapBurst } from './SnapBurst';
import { StoryIcon } from './StorybookIcons';
import {
  buildWordTimeline,
  InteractiveStoryScene,
  ReadAlongProse,
  StorybookBookshelf,
} from './StorybookSceneLayer';
import { TactileButton } from './TactileButton';
import { WHIT_ACCESSORIES, WhitAccessorySvg } from './WhitAccessories';
import { WhitMascot } from './WhitMascot';
import { ExhibitAnimalKind, ZooExhibitAnimalSvg } from './ZooExhibitAnimals';

const STORY_SERIF =
  Platform.OS === 'web'
    ? 'Georgia, "Iowan Old Style", "Palatino Linotype", serif'
    : undefined;

/** Flat-SVG golden sunburst rays behind Whit on "The End!" storybook finale page */
const FinaleSunburstSvg: React.FC<{ size: number }> = React.memo(({ size }) => {
  const rays = useMemo(() => {
    return Array.from({ length: 12 }, (_, i) => {
      const a0 = ((i * 30 - 9) * Math.PI) / 180;
      const a1 = ((i * 30 + 9) * Math.PI) / 180;
      const rOuter = i % 2 === 0 ? 96 : 82;
      const x1 = (100 + Math.cos(a0) * rOuter).toFixed(1);
      const y1 = (100 + Math.sin(a0) * rOuter).toFixed(1);
      const x2 = (100 + Math.cos(a1) * rOuter).toFixed(1);
      const y2 = (100 + Math.sin(a1) * rOuter).toFixed(1);
      return `100,100 ${x1},${y1} ${x2},${y2}`;
    });
  }, []);

  return (
    <Svg width={size} height={size} viewBox="0 0 200 200">
      <Circle cx="100" cy="100" r="68" fill="#FFE88A" opacity="0.48" />
      {rays.map((pts, idx) => (
        <Polygon
          key={idx}
          points={pts}
          fill={idx % 2 === 0 ? '#FFDC62' : '#FFF0AA'}
          opacity={idx % 2 === 0 ? 0.56 : 0.38}
        />
      ))}
      <Circle cx="100" cy="100" r="46" fill="#FFF9DC" opacity="0.9" />
    </Svg>
  );
});

/** Delicate gold corner flourish SVG for classic picture-book pages */
const PageCornerFlourish: React.FC<{ corner: 'tl' | 'tr' | 'bl' | 'br' }> =
  React.memo(({ corner }) => {
    const rot =
      corner === 'tl'
        ? '0deg'
        : corner === 'tr'
        ? '90deg'
        : corner === 'br'
        ? '180deg'
        : '270deg';
    const pos =
      corner === 'tl'
        ? { top: 8, left: 8 }
        : corner === 'tr'
        ? { top: 8, right: 8 }
        : corner === 'bl'
        ? { bottom: 8, left: 8 }
        : { bottom: 8, right: 8 };

    return (
      <View
        pointerEvents="none"
        style={[
          { position: 'absolute', width: 20, height: 20, transform: [{ rotate: rot }], zIndex: 4 },
          pos,
        ]}
      >
        <Svg width={20} height={20} viewBox="0 0 20 20">
          <Path
            d="M 2 18 L 2 4 Q 2 2 4 2 L 18 2"
            fill="none"
            stroke="#C99A49"
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.72"
          />
          <Circle cx="6.5" cy="6.5" r="1.8" fill="#D9A84E" opacity="0.8" />
        </Svg>
      </View>
    );
  });

/**
 * Storytime with Whit — Interactive 3-Page Hardcover Picture Storybook.
 * - Opens on a lush clothbound watercolor book cover ("Whit's Sunny Day", etc.)
 *   showing Whit wearing his equipped Toybox hat and narrating the title aloud.
 * - Turning pages animates a smooth spine-hinged parchment page sweep + synthesized
 *   paper rustle sound and reads each short story page aloud with ElevenLabs studio narration.
 * - Returning from a completed game physically turns the page to the next chapter
 *   and culminates on a narrated two-page golden "The End!" celebration spread.
 */
export const WhitAdventureTrail: React.FC = () => {
  const {
    activeAdventure,
    isMuted,
    toggleMute,
    whitAccessory,
    latestUnlockedAccessory,
    setWhitAccessory,
    adventuresCompletedToday,
    bookReadCounts,
    selectStorybook,
    shuffleAdventure,
    launchCurrentAdventureStop,
    startNewAdventureFromFinale,
    openAdventureBonusTreat,
    closeAdventureTrail,
  } = useApp();
  const { isTablet, isTabletLandscape, width } = useResponsive();

  const isSpreadLayout = width >= 680;
  const activeBook = useMemo(
    () => getStorybookById(activeAdventure?.bookId),
    [activeAdventure?.bookId]
  );
  const isTwilightBook = Boolean(activeAdventure && activeBook.mood === 'twilight');

  const isFinished = Boolean(
    activeAdventure && activeAdventure.currentIndex >= activeAdventure.stops.length
  );
  const currentTargetPage = activeAdventure
    ? Math.min(activeAdventure.currentIndex, activeAdventure.stops.length)
    : 0;

  // Book view state: null activeAdventure shows the Bookshelf; fresh book starts on Cover;
  // returning mid-story or post-game starts open on the spread!
  const [viewPhase, setViewPhase] = useState<'shelf' | 'cover' | 'open'>(() => {
    if (!activeAdventure) return 'shelf';
    return activeAdventure.completedStops.length > 0 ||
      activeAdventure.walkFromIndex !== null ||
      activeAdventure.currentIndex > 0
      ? 'open'
      : 'cover';
  });
  const [displayedPage, setDisplayedPage] = useState<number>(() => {
    if (!activeAdventure) return 0;
    if (
      activeAdventure.walkFromIndex !== null &&
      activeAdventure.walkFromIndex !== currentTargetPage
    ) {
      return activeAdventure.walkFromIndex;
    }
    return currentTargetPage;
  });

  // Measured spread width for exact spine-hinged page turn sheet math
  const [spreadWidth, setSpreadWidth] = useState<number>(
    Math.min(width - 64, 920)
  );
  const [isTurning, setIsTurning] = useState(false);
  const [isNarrating, setIsNarrating] = useState(false);
  const [highlightMode, setHighlightMode] = useState<'both' | 'sub' | null>(null);
  const [activeWordIndex, setActiveWordIndex] = useState<number | null>(null);
  const [burstTick, setBurstTick] = useState<number | null>(null);

  // Animations (100% useNativeDriver: true for buttery 60fps on iPad Safari WebKit)
  const bookAppearAnim = useRef(new Animated.Value(0)).current;
  const coverFlipAnim = useRef(new Animated.Value(0)).current;
  const pageTurnAnim = useRef(new Animated.Value(0)).current;
  const ctaPulse = useRef(new Animated.Value(1)).current;
  const sunSpin = useRef(new Animated.Value(0)).current;

  const swapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const voiceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const narrateEndTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const autoTurnTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wordTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const narrationSessionRef = useRef(0);
  const lastAdventureIdRef = useRef<string | null>(activeAdventure?.id ?? null);
  const lastProgressKeyRef = useRef<string>('');

  const stopWordHighlight = useCallback(() => {
    if (wordTimerRef.current) {
      clearInterval(wordTimerRef.current);
      wordTimerRef.current = null;
    }
    setActiveWordIndex(null);
    setHighlightMode(null);
  }, []);

  const clearPendingTimers = useCallback(() => {
    narrationSessionRef.current += 1;
    if (swapTimerRef.current) {
      clearTimeout(swapTimerRef.current);
      swapTimerRef.current = null;
    }
    if (voiceTimerRef.current) {
      clearTimeout(voiceTimerRef.current);
      voiceTimerRef.current = null;
    }
    if (narrateEndTimerRef.current) {
      clearTimeout(narrateEndTimerRef.current);
      narrateEndTimerRef.current = null;
    }
    if (autoTurnTimerRef.current) {
      clearTimeout(autoTurnTimerRef.current);
      autoTurnTimerRef.current = null;
    }
    stopWordHighlight();
    setIsNarrating(false);
  }, [stopWordHighlight]);

  useEffect(() => {
    soundEngine.warmStorySprite();
    return () => {
      clearPendingTimers();
      soundEngine.stopVoice();
    };
  }, [clearPendingTimers]);

  useEffect(() => {
    if (isMuted) {
      narrationSessionRef.current += 1;
      if (narrateEndTimerRef.current) {
        clearTimeout(narrateEndTimerRef.current);
        narrateEndTimerRef.current = null;
      }
      stopWordHighlight();
      setIsNarrating(false);
    }
  }, [isMuted, stopWordHighlight]);

  const unlockedHatMeta = useMemo(() => {
    if (!latestUnlockedAccessory) return null;
    return WHIT_ACCESSORIES.find((a) => a.id === latestUnlockedAccessory) ?? null;
  }, [latestUnlockedAccessory]);

  const wearingUnlockedHat =
    Boolean(unlockedHatMeta) && whitAccessory === unlockedHatMeta?.id;

  const playNarration = useCallback(
    (
      phrases: string[],
      followUpWord?: string | null,
      wordHighlight: 'both' | 'sub' | null = null
    ) => {
      narrationSessionRef.current += 1;
      const mySession = narrationSessionRef.current;

      if (narrateEndTimerRef.current) {
        clearTimeout(narrateEndTimerRef.current);
        narrateEndTimerRef.current = null;
      }
      stopWordHighlight();
      soundEngine.warmStorySprite();

      const gapSec = 0.045;
      const gapMs = Math.round(gapSec * 1000);
      const durationsMs = soundEngine.getStoryPhraseDurationsMs(phrases);
      const totalEstMs = durationsMs.reduce(
        (sum, d, i) => sum + d + (i < durationsMs.length - 1 ? gapMs : 0),
        0
      );
      const timeline = wordHighlight
        ? buildWordTimeline(phrases, durationsMs, gapMs)
        : [];

      const beginHighlightClock = () => {
        if (narrationSessionRef.current !== mySession) return;
        setIsNarrating(true);
        if (wordHighlight && timeline.length > 0) {
          const startedAt =
            typeof performance !== 'undefined' ? performance.now() : Date.now();
          setHighlightMode(wordHighlight);
          setActiveWordIndex(0);
          let lastIdx = 0;

          wordTimerRef.current = setInterval(() => {
            if (narrationSessionRef.current !== mySession) {
              if (wordTimerRef.current) {
                clearInterval(wordTimerRef.current);
                wordTimerRef.current = null;
              }
              return;
            }
            const now =
              typeof performance !== 'undefined' ? performance.now() : Date.now();
            const elapsed = now - startedAt;
            let nextIdx = lastIdx;
            for (let i = 0; i < timeline.length; i++) {
              if (elapsed >= timeline[i].startMs) {
                nextIdx = timeline[i].wordIndex;
              } else {
                break;
              }
            }
            if (nextIdx !== lastIdx) {
              lastIdx = nextIdx;
              setActiveWordIndex(nextIdx);
            }
          }, 42);
        }

        const totalHighlightMs = totalEstMs + (followUpWord ? 1850 : 240);
        narrateEndTimerRef.current = setTimeout(() => {
          if (narrationSessionRef.current !== mySession) return;
          narrateEndTimerRef.current = null;
          stopWordHighlight();
          setIsNarrating(false);
        }, totalHighlightMs);
      };

      const durMs = soundEngine.speakStorySequence(phrases, {
        gapSec,
        onStart: beginHighlightClock,
      });
      if (followUpWord) {
        soundEngine.speakWord(followUpWord, { queue: true, minGapSec: 0.18 });
      }
      if (durMs <= 0) {
        stopWordHighlight();
        setIsNarrating(false);
      }
    },
    [stopWordHighlight]
  );

  const speakCoverTitle = useCallback(
    (title: string, immediate = false) => {
      if (voiceTimerRef.current) clearTimeout(voiceTimerRef.current);
      const run = () => {
        if (immediate) soundEngine.unlock();
        playNarration([title], null, null);
      };
      if (immediate) {
        run();
      } else {
        voiceTimerRef.current = setTimeout(run, 260);
      }
    },
    [playNarration]
  );

  // Read aloud the studio ElevenLabs picture-book narration with synced word highlighting!
  const speakPageCue = useCallback(
    (pageIdx: number, _isAfterFinish: boolean, immediate = false) => {
      if (!activeAdventure) return;
      if (voiceTimerRef.current) clearTimeout(voiceTimerRef.current);

      const run = () => {
        if (immediate) soundEngine.unlock();

        if (pageIdx >= activeAdventure.stops.length) {
          const bonusCue = latestUnlockedAccessory ? 'New hat unlocked!' : null;
          playNarration([STORY_FINALE_NARRATION], bonusCue, 'both');
          return;
        }

        const stop = activeAdventure.stops[pageIdx];
        if (!stop) return;
        const beat = getStoryPageBeat(
          stop.gameId,
          pageIdx,
          activeAdventure.mood ?? 'day'
        );
        const isDone = activeAdventure.completedStops.includes(pageIdx);
        if (isDone) {
          playNarration([beat.doneLine], null, 'sub');
        } else {
          playNarration([beat.openerLine, beat.bodyNarration], null, 'both');
        }
      };

      if (immediate) {
        run();
      } else {
        voiceTimerRef.current = setTimeout(run, 200);
      }
    },
    [activeAdventure, latestUnlockedAccessory, playNarration]
  );

  // Trigger a physical spine-hinged parchment page turn to any allowed page index (0..3)
  const animatePageTurn = useCallback(
    (targetPage: number, direction: 'forward' | 'backward', afterWin = false) => {
      narrationSessionRef.current += 1;
      if (swapTimerRef.current) clearTimeout(swapTimerRef.current);
      if (voiceTimerRef.current) clearTimeout(voiceTimerRef.current);
      if (narrateEndTimerRef.current) clearTimeout(narrateEndTimerRef.current);
      stopWordHighlight();

      soundEngine.unlock();
      soundEngine.stopVoice();
      soundEngine.playPageTurn();
      setIsNarrating(false);
      setIsTurning(true);

      const startVal = direction === 'forward' ? 0 : 1;
      const endVal = direction === 'forward' ? 1 : 0;
      pageTurnAnim.setValue(startVal);

      // Swap underlying page copy right when the folding leaf passes the center spine!
      swapTimerRef.current = setTimeout(() => {
        setDisplayedPage(targetPage);
      }, 255);

      Animated.timing(pageTurnAnim, {
        toValue: endVal,
        duration: 540,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) {
          setIsTurning(false);
          setDisplayedPage(targetPage);
          setBurstTick(Date.now());
          speakPageCue(targetPage, afterWin);
        }
      });
    },
    [pageTurnAnim, speakPageCue, stopWordHighlight]
  );

  // Sync book state when returning to Bookshelf, opening a fresh book, or returning from a completed game stop
  useEffect(() => {
    if (!activeAdventure) {
      clearPendingTimers();
      lastAdventureIdRef.current = null;
      lastProgressKeyRef.current = 'shelf';
      setIsTurning(false);
      setViewPhase('shelf');
      return;
    }
    const progressKey = `${activeAdventure.id}:${activeAdventure.currentIndex}:${activeAdventure.walkFromIndex}`;
    if (lastProgressKeyRef.current === progressKey) return;
    lastProgressKeyRef.current = progressKey;

    clearPendingTimers();

    const isBrandNewBook =
      activeAdventure.id !== lastAdventureIdRef.current ||
      (activeAdventure.completedStops.length === 0 &&
        activeAdventure.walkFromIndex === null &&
        activeAdventure.currentIndex === 0);

    lastAdventureIdRef.current = activeAdventure.id;

    if (isBrandNewBook && activeAdventure.completedStops.length === 0 && activeAdventure.walkFromIndex === null) {
      // Fresh clothbound book arrives gently onto screen & reads its title aloud!
      setIsTurning(false);
      setDisplayedPage(0);
      setViewPhase('cover');
      coverFlipAnim.setValue(0);
      bookAppearAnim.setValue(0);
      Animated.spring(bookAppearAnim, {
        toValue: 1,
        friction: 6.2,
        tension: 95,
        useNativeDriver: true,
      }).start();
      speakCoverTitle(activeAdventure.title, false);
      return;
    }

    // Returning right after completing a game -> show the finished page briefly, then physically TURN THE PAGE!
    const fromIdx = activeAdventure.walkFromIndex;
    const nextIdx = Math.min(activeAdventure.currentIndex, activeAdventure.stops.length);

    setViewPhase('open');
    bookAppearAnim.setValue(1);

    if (fromIdx !== null && fromIdx !== nextIdx) {
      setDisplayedPage(fromIdx);
      autoTurnTimerRef.current = setTimeout(() => {
        animatePageTurn(nextIdx, 'forward', true);
      }, 280);
    } else {
      setDisplayedPage(nextIdx);
      setBurstTick(Date.now());
      speakPageCue(nextIdx, false);
    }
  }, [
    activeAdventure,
    animatePageTurn,
    bookAppearAnim,
    clearPendingTimers,
    coverFlipAnim,
    speakCoverTitle,
    speakPageCue,
  ]);

  // Ambient CTA pulse & finale sunburst spin
  useEffect(() => {
    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(ctaPulse, {
          toValue: 1.035,
          duration: 780,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(ctaPulse, {
          toValue: 1,
          duration: 780,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );

    const spinLoop = Animated.loop(
      Animated.timing(sunSpin, {
        toValue: 1,
        duration: 15000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );

    pulseLoop.start();
    spinLoop.start();
    return () => {
      pulseLoop.stop();
      spinLoop.stop();
    };
  }, [ctaPulse, sunSpin]);

  // Open the closed hardcover book into Page 1 with a smooth animated cover swing + page sound!
  const handleOpenBook = useCallback(() => {
    if (viewPhase !== 'cover' || isTurning) return;
    if (voiceTimerRef.current) clearTimeout(voiceTimerRef.current);
    if (narrateEndTimerRef.current) clearTimeout(narrateEndTimerRef.current);
    soundEngine.unlock();
    soundEngine.stopVoice();
    soundEngine.playPageTurn();
    setIsNarrating(false);
    setIsTurning(true);
    coverFlipAnim.setValue(0);

    Animated.timing(coverFlipAnim, {
      toValue: 1,
      duration: 360,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: true,
    }).start(() => {
      setViewPhase('open');
      setDisplayedPage(0);
      bookAppearAnim.setValue(0.84);
      Animated.spring(bookAppearAnim, {
        toValue: 1,
        friction: 6.5,
        tension: 110,
        useNativeDriver: true,
      }).start();
      setIsTurning(false);
      setBurstTick(Date.now());
      speakPageCue(0, false);
    });
  }, [bookAppearAnim, coverFlipAnim, isTurning, speakPageCue, viewPhase]);

  const handleTurnToPage = useCallback(
    (targetPage: number) => {
      if (!activeAdventure || isTurning) return;
      const maxReachable = Math.min(
        activeAdventure.currentIndex,
        activeAdventure.stops.length
      );
      if (targetPage < 0 || targetPage > maxReachable || targetPage === displayedPage) {
        return;
      }
      animatePageTurn(
        targetPage,
        targetPage > displayedPage ? 'forward' : 'backward',
        false
      );
    },
    [activeAdventure, animatePageTurn, displayedPage, isTurning]
  );

  const handleWearNewHat = () => {
    if (!unlockedHatMeta) return;
    soundEngine.unlock();
    setWhitAccessory(unlockedHatMeta.id);
    soundEngine.playGorillaGiggle();
    soundEngine.speakWord(unlockedHatMeta.label);
    setBurstTick(Date.now());
  };

  const handleReturnToShelf = () => {
    clearPendingTimers();
    soundEngine.stopVoice();
    soundEngine.playCardFlip();
    setViewPhase('shelf');
  };

  const handleSelectBookFromShelf = (bookId: Parameters<typeof selectStorybook>[0]) => {
    selectStorybook(bookId);
    // If re-opening the exact same unstarted book already loaded in state, flip cleanly from shelf to cover!
    if (activeAdventure && activeAdventure.bookId === bookId) {
      if (activeAdventure.completedStops.length > 0 && !activeAdventure.bonusClaimed) {
        setViewPhase('open');
      } else {
        setViewPhase('cover');
        speakCoverTitle(activeAdventure.title, true);
      }
    }
  };

  const isShelfView = !activeAdventure || viewPhase === 'shelf';
  const sealsEarnedCount = STORYBOOK_CATALOG.filter(
    (b) => (bookReadCounts[b.id] ?? 0) > 0
  ).length;
  const btnSize = isTablet ? 56 : 46;
  const sunRotate = sunSpin.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  // Page-turn sheet transforms mathematically hinged on the exact center spine!
  const halfW = Math.max(160, spreadWidth / 2);
  const rightLeafScaleX = pageTurnAnim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [1, 0.01, 0.01],
  });
  const rightLeafTranslateX = pageTurnAnim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0, -halfW * 0.495, -halfW * 0.495],
  });
  const rightLeafOpacity = pageTurnAnim.interpolate({
    inputRange: [0, 0.49, 0.51, 1],
    outputRange: [0.98, 0.96, 0, 0],
  });

  const leftLeafScaleX = pageTurnAnim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0.01, 0.01, 1],
  });
  const leftLeafTranslateX = pageTurnAnim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [halfW * 0.495, halfW * 0.495, 0],
  });
  const leftLeafOpacity = pageTurnAnim.interpolate({
    inputRange: [0, 0.49, 0.51, 1],
    outputRange: [0, 0, 0.96, 0.98],
  });

  const turnShadowOpacity = pageTurnAnim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0, 0.34, 0],
  });

  // Phone single-page turn sheet (hinged along the left spine edge!)
  const phoneLeafScaleX = pageTurnAnim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [1, 0.02, 1],
  });
  const phoneLeafTranslateX = pageTurnAnim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0, -spreadWidth * 0.49, 0],
  });
  const phoneLeafOpacity = pageTurnAnim.interpolate({
    inputRange: [0, 0.12, 0.88, 1],
    outputRange: [0, 0.96, 0.96, 0],
  });

  // Closed cover entrance + open swing transforms
  const coverEnterScale = bookAppearAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.86, 1],
  });
  const coverSwingScaleX = coverFlipAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0.08],
  });
  const coverSwingTranslateX = coverFlipAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -140],
  });
  const coverSwingOpacity = coverFlipAnim.interpolate({
    inputRange: [0, 0.75, 1],
    outputRange: [1, 0.72, 0],
  });

  const isViewingFinale = Boolean(
    activeAdventure && displayedPage >= activeAdventure.stops.length
  );
  const activePageStop =
    activeAdventure && !isViewingFinale
      ? activeAdventure.stops[displayedPage]
      : null;
  const activePageMeta = activePageStop
    ? GAMES.find((g) => g.id === activePageStop.gameId) ?? null
    : null;
  const activePageBeat =
    activeAdventure && activePageStop
      ? getStoryPageBeat(
          activePageStop.gameId,
          displayedPage,
          activeAdventure.mood ?? 'day'
        )
      : null;
  const isDisplayedPageDone = Boolean(
    activeAdventure &&
      !isViewingFinale &&
      activeAdventure.completedStops.includes(displayedPage)
  );
  const isDisplayedPageCurrent = Boolean(
    activeAdventure &&
      !isViewingFinale &&
      displayedPage === activeAdventure.currentIndex
  );

  /** Mini interactive page bookmark dots across Pages 1-3 & The End */
  const renderPageBookmarkBar = () => {
    if (!activeAdventure) return null;
    return (
      <View style={styles.bookmarkBar}>
        {[0, 1, 2].map((idx) => {
          const done = activeAdventure.completedStops.includes(idx);
          const isCurrent = idx === activeAdventure.currentIndex && !isFinished;
          const isShowing = idx === displayedPage;
          const reachable = idx <= activeAdventure.currentIndex;

          return (
            <Pressable
              key={idx}
              onPress={() => handleTurnToPage(idx)}
              disabled={!reachable || isShowing}
              accessibilityRole="button"
              accessibilityLabel={`Turn to Page ${idx + 1}`}
              style={[
                styles.bookmarkChip,
                done && styles.bookmarkChipDone,
                isCurrent && styles.bookmarkChipCurrent,
                isShowing && styles.bookmarkChipShowing,
                !reachable && styles.bookmarkChipLocked,
              ]}
            >
              {done ? (
                <StoryIcon name="check" size={11} color="#FFFFFF" />
              ) : (
                <Text
                  style={[
                    styles.bookmarkChipNum,
                    isShowing && styles.bookmarkChipNumShowing,
                  ]}
                >
                  {idx + 1}
                </Text>
              )}
            </Pressable>
          );
        })}

        {/* Connector dots + Finale Treasure bookmark */}
        <View style={styles.bookmarkConnector} />
        <Pressable
          onPress={() => handleTurnToPage(3)}
          disabled={!isFinished || isViewingFinale}
          accessibilityRole="button"
          accessibilityLabel="Turn to The End treasure page"
          style={[
            styles.bookmarkTreasureChip,
            isFinished && styles.bookmarkTreasureReady,
            isViewingFinale && styles.bookmarkChipShowing,
          ]}
        >
          <StarIcon size={13} filled={isFinished} />
          <Text style={styles.bookmarkTreasureText}>End</Text>
        </Pressable>
      </View>
    );
  };

  /** Tactile storybook "Read Aloud" pill button with warm golden active glow while narrating */
  const renderReadAloudPill = (compact = false) => (
    <Pressable
      onPress={() => speakPageCue(displayedPage, false, true)}
      accessibilityRole="button"
      accessibilityLabel="Read this story page aloud"
      style={[
        styles.readAloudBtn,
        compact && styles.readAloudBtnCompact,
        isNarrating && styles.readAloudBtnActive,
      ]}
    >
      <SoundIcon
        muted={isMuted}
        size={compact ? 14 : 15}
        color={isNarrating ? '#6E3E05' : COLORS.woodDark}
      />
      {!compact && (
        <Text
          style={[
            styles.readAloudText,
            isNarrating && styles.readAloudTextActive,
          ]}
        >
          {isNarrating ? 'Reading...' : 'Read Aloud'}
        </Text>
      )}
    </Pressable>
  );

  /** Synced word-by-word Read-Along picture-book serif prose */
  const renderStoryProse = (
    mainLine: string,
    subLine: string,
    compact = false
  ) => (
    <ReadAlongProse
      mainLine={mainLine}
      subLine={subLine}
      isNarrating={isNarrating}
      highlightMode={highlightMode}
      activeWordIndex={activeWordIndex}
      compact={compact}
      onPress={() => speakPageCue(displayedPage, false, true)}
    />
  );

  /** Interactive "Touch the Page" Watercolor Scene (sun/moon, stars/clouds/bubbles, Whit & Friend!) */
  const renderIllustratedScene = (
    backdropKey: keyof typeof STORYBOOK_ASSETS,
    friendAnimal: ExhibitAnimalKind,
    friendName: string,
    height: number,
    compact = false
  ) => (
    <InteractiveStoryScene
      backdropKey={backdropKey as Parameters<typeof InteractiveStoryScene>[0]['backdropKey']}
      friendAnimal={friendAnimal}
      friendName={friendName}
      height={height}
      compact={compact}
      mood={activeAdventure?.mood ?? 'day'}
      bookId={activeAdventure?.bookId ?? 'sunny-day'}
      isPageDone={isDisplayedPageDone}
      pageKey={`${activeAdventure?.id ?? 'shelf'}-${displayedPage}`}
      whitBurstTick={burstTick}
      onWhitBurst={() => setBurstTick(Date.now())}
    />
  );

  return (
    <View style={[styles.container, isTablet && styles.containerTablet]}>
      {/* Top Bar: Home | Carved Storybook Title Ribbon | Bookshelf + Audio */}
      <View style={[styles.topBar, isTablet && styles.topBarTablet]}>
        <TactileButton
          onPress={closeAdventureTrail}
          accessibilityLabel="Back to Home"
          style={{ width: btnSize }}
        >
          <View
            style={[
              styles.homeBtn,
              {
                width: btnSize,
                height: btnSize,
                borderRadius: isTablet ? 20 : 16,
              },
            ]}
          >
            <HomeIcon size={isTablet ? 27 : 22} color="#FFF9EC" />
          </View>
        </TactileButton>

        <View
          style={[
            styles.titleBarPill,
            isTablet && styles.titleBarPillTablet,
            !isShelfView && isTwilightBook && styles.titleBarPillTwilight,
          ]}
        >
          <View style={styles.titleBarSheen} pointerEvents="none" />
          {isTablet && <View style={styles.titleBarRivetL} pointerEvents="none" />}
          {isTablet && <View style={styles.titleBarRivetR} pointerEvents="none" />}
          {isTablet && (
            <StoryIcon
              name={!isShelfView && isTwilightBook ? 'moon' : 'star'}
              size={19}
              color={!isShelfView && isTwilightBook ? '#FDE178' : undefined}
            />
          )}
          <Text
            style={[styles.titleBarText, isTablet && styles.titleBarTextTablet]}
            numberOfLines={1}
          >
            {isShelfView
              ? isTablet
                ? 'Whit’s Storybook Shelf'
                : 'Storybooks'
              : isTablet
              ? activeAdventure.title
              : activeBook.shortTitle}
          </Text>
          {isShelfView ? (
            <View style={styles.headerStarsTrack}>
              <StarIcon size={isTablet ? 16 : 14} filled />
              <Text style={styles.headerSealsText}>
                {sealsEarnedCount}/{STORYBOOK_CATALOG.length}
              </Text>
            </View>
          ) : (
            <View style={styles.headerStarsTrack}>
              {[0, 1, 2].map((idx) => (
                <StarIcon
                  key={idx}
                  size={isTablet ? 18 : 14}
                  filled={activeAdventure.completedStops.includes(idx)}
                />
              ))}
            </View>
          )}
        </View>

        <View style={styles.topRightRow}>
          {!isShelfView && (
            <TactileButton
              onPress={handleReturnToShelf}
              accessibilityLabel="Open Whit’s Bookshelf"
            >
              <View
                style={[
                  styles.shuffleBtn,
                  isTablet && styles.shuffleBtnTablet,
                ]}
              >
                <StoryIcon
                  name="flip"
                  size={isTablet ? 19 : 17}
                  color={COLORS.woodDark}
                />
                {isTablet && <Text style={styles.shuffleBtnText}>Bookshelf</Text>}
              </View>
            </TactileButton>
          )}

          <TactileButton
            onPress={toggleMute}
            accessibilityLabel={isMuted ? 'Unmute sound' : 'Mute sound'}
            style={{ width: btnSize }}
          >
            <View
              style={[
                styles.muteBtn,
                {
                  width: btnSize,
                  height: btnSize,
                  borderRadius: isTablet ? 20 : 16,
                },
              ]}
            >
              <SoundIcon
                muted={isMuted}
                size={isTablet ? 25 : 21}
                color={COLORS.woodDark}
              />
            </View>
          </TactileButton>
        </View>
      </View>

      {/* VIEW 0: WHIT'S WOODEN STORYBOOK BOOKSHELF */}
      {isShelfView ? (
        <StorybookBookshelf
          bookReadCounts={bookReadCounts}
          activeAdventure={activeAdventure}
          isTablet={isTablet}
          isTabletLandscape={isTabletLandscape}
          onSelectBook={handleSelectBookFromShelf}
          onSurpriseMe={shuffleAdventure}
        />
      ) : viewPhase === 'cover' ? (
        /* VIEW 1: CLOSED CLOTHBOUND HARDCOVER STORYBOOK COVER */
        <View style={styles.coverStage}>
          <Animated.View
            style={[
              styles.closedBookOuter,
              isTablet && styles.closedBookOuterTablet,
              isTabletLandscape && styles.closedBookOuterLandscape,
              {
                opacity: coverSwingOpacity,
                transform: [
                  { scale: coverEnterScale },
                  { translateX: coverSwingTranslateX },
                  { scaleX: coverSwingScaleX },
                ],
              },
            ]}
          >
            {/* Stacked thick cream paper pages visible on the right edge */}
            <View style={styles.closedBookPageStack} pointerEvents="none">
              <View style={styles.pageEdgeRule} />
              <View style={styles.pageEdgeRule} />
              <View style={styles.pageEdgeRule} />
            </View>

            {/* Tactile Clothbound Hardcover Front (themed per curated book!) */}
            <Pressable
              onPress={handleOpenBook}
              accessibilityRole="button"
              accessibilityLabel={`Open ${activeAdventure.title} storybook`}
              style={[
                styles.closedBookCoverShell,
                {
                  backgroundColor: activeBook.spineColor,
                  borderColor: activeBook.spineDark,
                },
              ]}
            >
              {/* Left cloth spine with gold embossed bands */}
              <View
                style={[
                  styles.closedBookSpine,
                  {
                    backgroundColor: activeBook.spineColor,
                    borderRightColor: activeBook.spineDark,
                  },
                ]}
                pointerEvents="none"
              >
                <View
                  style={[
                    styles.spineGoldBand,
                    { backgroundColor: activeBook.accentColor },
                  ]}
                />
                <View
                  style={[
                    styles.spineGoldBand,
                    { backgroundColor: activeBook.accentColor },
                  ]}
                />
                <View
                  style={[
                    styles.spineGoldBand,
                    { backgroundColor: activeBook.accentColor },
                  ]}
                />
              </View>

              {/* Watercolor botanical archway cover painting */}
              <View style={styles.closedBookFrontFace}>
                <Image
                  source={STORYBOOK_ASSETS.storybookCover}
                  style={styles.fillImgAbs}
                  resizeMode="cover"
                />
                {isTwilightBook && (
                  <View style={styles.coverTwilightWash} pointerEvents="none" />
                )}
                <View
                  style={[
                    styles.coverGoldInnerFrame,
                    { borderColor: activeBook.accentColor },
                  ]}
                  pointerEvents="none"
                />

                {/* Gold-Embossed Storybook Title Plaque */}
                <View
                  style={[
                    styles.coverTitleCartouche,
                    isTwilightBook && styles.coverTitleCartoucheTwilight,
                  ]}
                >
                  <Text
                    style={[
                      styles.coverSeriesEyebrow,
                      isTwilightBook && { color: '#FDE178' },
                    ]}
                  >
                    {isTwilightBook
                      ? 'A COZY STARLIGHT BEDTIME STORY'
                      : `A WHIT’S WORLD STORY • ${activeBook.tagline.toUpperCase()}`}
                  </Text>
                  <Text
                    style={[
                      styles.coverBookTitle,
                      isTwilightBook && { color: '#FFF8DC' },
                      isTablet && { fontSize: 27 },
                    ]}
                    numberOfLines={2}
                  >
                    {activeAdventure.title}
                  </Text>
                </View>

                {/* Animated Whit standing right inside the sunlit/moonlit botanical archway */}
                <View style={styles.coverWhitCenter}>
                  <WhitMascot
                    mood="wave"
                    size={isTabletLandscape ? 148 : isTablet ? 168 : 132}
                    interactive
                    onPress={handleOpenBook}
                  />
                </View>

                {/* 3 Tiny Story Chapter Stamp Previews */}
                <View style={styles.coverStampRow}>
                  {activeAdventure.stops.map((stop, idx) => (
                    <React.Fragment key={`${stop.gameId}-${idx}`}>
                      <View style={styles.coverMiniStamp}>
                        <Image
                          source={STORYBOOK_GAME_ICONS[stop.gameId]}
                          style={styles.fillImg}
                          resizeMode="cover"
                        />
                      </View>
                      {idx < 2 && <View style={styles.coverStampDot} />}
                    </React.Fragment>
                  ))}
                  <View style={styles.coverStampDot} />
                  <View style={[styles.coverMiniStamp, styles.coverChestStamp]}>
                    <Image
                      source={STORYBOOK_ASSETS.iconToybox}
                      style={styles.fillImg}
                      resizeMode="cover"
                    />
                  </View>
                </View>

                {/* Gently Pulsing "Open Book!" Golden Clasp CTA */}
                <Animated.View
                  style={[
                    styles.openBookBtnWrap,
                    { transform: [{ scale: ctaPulse }] },
                  ]}
                >
                  <View style={styles.openBookBtn}>
                    <View style={styles.primaryCtaSheen} pointerEvents="none" />
                    <View style={styles.ctaPlayMedallion}>
                      <PlayNextIcon size={17} color={COLORS.woodDark} />
                    </View>
                    <Text style={[styles.openBookBtnText, isTablet && { fontSize: 20 }]}>
                      Open Book!
                    </Text>
                  </View>
                </Animated.View>
              </View>
            </Pressable>
          </Animated.View>
        </View>
      ) : isSpreadLayout ? (
        /* VIEW 2: OPEN TWO-PAGE PICTURE BOOK SPREAD (TABLET LANDSCAPE & PORTRAIT) */
        <View style={styles.spreadStageOuter}>
          <Animated.View
            style={[
              styles.hardcoverBinding,
              isTabletLandscape && styles.hardcoverBindingLandscape,
              {
                backgroundColor: activeBook.spineColor,
                borderColor: activeBook.spineDark,
                transform: [{ scale: bookAppearAnim }],
              },
            ]}
          >
            {/* Stacked paper page lips visible on BOTH left & right outer edges */}
            <View style={styles.leftPaperStack} pointerEvents="none" />
            <View style={styles.rightPaperStack} pointerEvents="none" />

            {/* Dangling Crimson & Gold Satin Ribbon Bookmark at Spine */}
            <View style={styles.ribbonBookmarkTop} pointerEvents="none" />
            <View style={styles.ribbonBookmarkTail} pointerEvents="none" />

            {/* Open Two-Page Cream Parchment Spread */}
            <View
              style={styles.openSpreadBox}
              onLayout={(e) => {
                const w = e.nativeEvent.layout.width;
                if (w > 240) setSpreadWidth(w);
              }}
            >
              {isViewingFinale ? (
                /* THE END! — TWO-PAGE GOLDEN FINALE SPREAD */
                <>
                  {/* LEFT FINALE PAGE: Sunburst Whit + Closing Rhyme + 3 Stamped Story Pages */}
                  <View style={[styles.bookPage, styles.leftPage]}>
                    <PageCornerFlourish corner="tl" />
                    <PageCornerFlourish corner="bl" />
                    <View style={styles.leftSpineShade} pointerEvents="none" />

                    <View style={styles.pageTopMetaRow}>
                      <View style={styles.finalePageRibbon}>
                        <StoryIcon name="medal" size={16} />
                        <Text style={styles.finalePageRibbonText}>THE END!</Text>
                        <StoryIcon name="sparkle" size={15} />
                      </View>
                      {renderReadAloudPill()}
                    </View>

                    <View style={styles.finaleWhitCenter}>
                      <Animated.View
                        pointerEvents="none"
                        style={[
                          styles.sunburstWrap,
                          {
                            width: isTabletLandscape ? 186 : 206,
                            height: isTabletLandscape ? 186 : 206,
                            transform: [{ rotate: sunRotate }],
                          },
                        ]}
                      >
                        <FinaleSunburstSvg size={isTabletLandscape ? 186 : 206} />
                      </Animated.View>
                      <WhitMascot
                        mood="cheer"
                        size={isTabletLandscape ? 148 : 164}
                        interactive
                        onPress={() => setBurstTick(Date.now())}
                      />
                      {burstTick && (
                        <View style={styles.burstOverlay} pointerEvents="none">
                          <SnapBurst
                            key={burstTick}
                            size={isTabletLandscape ? 150 : 164}
                          />
                        </View>
                      )}
                    </View>

                    {renderStoryProse(STORY_FINALE_LINE_1, STORY_FINALE_LINE_2)}

                    <View style={styles.trophyStrip}>
                      {activeAdventure.stops.map((stop, idx) => {
                        const meta = GAMES.find((g) => g.id === stop.gameId);
                        return (
                          <Pressable
                            key={`${stop.gameId}-${idx}`}
                            onPress={() => handleTurnToPage(idx)}
                            style={styles.trophyChip}
                          >
                            <View style={styles.trophyThumbWrap}>
                              <Image
                                source={STORYBOOK_GAME_ICONS[stop.gameId]}
                                style={styles.fillImg}
                                resizeMode="cover"
                              />
                            </View>
                            <View style={styles.trophyCheckDot}>
                              <StoryIcon name="check" size={9} color="#FFFFFF" />
                            </View>
                            <Text style={styles.trophyLabel} numberOfLines={1}>
                              {meta?.title ?? ''}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>

                  {/* Center Stitched Spine Gutter */}
                  <View style={styles.centerSpineCrease} pointerEvents="none" />

                  {/* RIGHT FINALE PAGE: Treasure Rewards + Read a New Book + Bonus Play Pages */}
                  <View style={[styles.bookPage, styles.rightPage]}>
                    <PageCornerFlourish corner="tr" />
                    <PageCornerFlourish corner="br" />
                    <View style={styles.rightSpineShade} pointerEvents="none" />

                    <View style={styles.pageTopMetaRow}>
                      {renderPageBookmarkBar()}
                    </View>

                    <View style={styles.finaleRewardsStack}>
                      <View style={styles.bonusStarsPill}>
                        <View style={styles.bonusChestMini}>
                          <Image
                            source={STORYBOOK_ASSETS.iconToybox}
                            style={styles.fillImg}
                            resizeMode="cover"
                          />
                        </View>
                        <StarIcon size={22} filled />
                        <StarIcon size={22} filled />
                        <Text style={styles.bonusStarsText}>+2 Bonus Stars!</Text>
                      </View>

                      {activeAdventure.bonusSticker && (
                        <View style={styles.bonusStickerCard}>
                          <ZooExhibitAnimalSvg
                            animal={activeAdventure.bonusSticker as ExhibitAnimalKind}
                            size={46}
                          />
                          <View style={{ flex: 1 }}>
                            <View style={styles.eyebrowRow}>
                              <StoryIcon name="gift" size={13} />
                              <Text style={styles.stickerEyebrow}>NEW ZOO FRIEND!</Text>
                            </View>
                            <Text style={styles.rewardTitle} numberOfLines={1}>
                              {getAnimalDisplayName(activeAdventure.bonusSticker)} Joined!
                            </Text>
                          </View>
                        </View>
                      )}

                      {unlockedHatMeta && (
                        <View style={styles.bonusHatCard}>
                          <WhitAccessorySvg accessory={unlockedHatMeta.id} size={40} />
                          <View style={{ flex: 1 }}>
                            <View style={styles.eyebrowRow}>
                              <StoryIcon name="sparkle" size={13} />
                              <Text style={styles.hatEyebrow}>NEW HAT UNLOCKED!</Text>
                            </View>
                            <Text style={styles.rewardTitle} numberOfLines={1}>
                              {unlockedHatMeta.label}
                            </Text>
                          </View>
                          <TactileButton
                            onPress={handleWearNewHat}
                            accessibilityLabel={`Put ${unlockedHatMeta.label} on Whit`}
                          >
                            <View
                              style={[
                                styles.wearBtn,
                                wearingUnlockedHat && styles.wearBtnOn,
                              ]}
                            >
                              <Text
                                style={[
                                  styles.wearBtnText,
                                  wearingUnlockedHat && { color: '#195428' },
                                ]}
                              >
                                {wearingUnlockedHat ? 'On!' : 'Wear It!'}
                              </Text>
                            </View>
                          </TactileButton>
                        </View>
                      )}
                    </View>

                    <Animated.View
                      style={[
                        styles.rightCtaWrap,
                        { transform: [{ scale: ctaPulse }] },
                      ]}
                    >
                      <TactileButton
                        onPress={startNewAdventureFromFinale}
                        accessibilityLabel="Read a brand-new storybook with Whit"
                        style={{ width: '100%' }}
                      >
                        <View style={styles.primaryCta}>
                          <View style={styles.primaryCtaSheen} pointerEvents="none" />
                          <View style={styles.ctaPlayMedallion}>
                            <PlayNextIcon size={19} color={COLORS.woodDark} />
                          </View>
                          <Text style={styles.primaryCtaText} numberOfLines={1}>
                            Back to Bookshelf!
                          </Text>
                        </View>
                      </TactileButton>
                    </Animated.View>

                    <View style={styles.bonusTreatsSection}>
                      <Text style={styles.bonusTreatsHeading}>
                        Or Try a Bonus Creative Page:
                      </Text>
                      <View style={styles.bonusTreatsRow}>
                        {ADVENTURE_BONUS_TREATS.map((treat) => (
                          <TactileButton
                            key={treat.gameId}
                            onPress={() => openAdventureBonusTreat(treat.gameId)}
                            accessibilityLabel={`Play ${treat.label}`}
                            style={{ flex: 1 }}
                          >
                            <View
                              style={[
                                styles.bonusTreatCard,
                                {
                                  backgroundColor: treat.bg,
                                  borderColor: treat.border,
                                },
                              ]}
                            >
                              <View style={styles.bonusTreatThumb}>
                                <Image
                                  source={STORYBOOK_GAME_ICONS[treat.gameId]}
                                  style={styles.fillImg}
                                  resizeMode="cover"
                                />
                              </View>
                              <Text style={styles.bonusTreatTitle} numberOfLines={1}>
                                {treat.label.replace('Zoo ', '')}
                              </Text>
                            </View>
                          </TactileButton>
                        ))}
                      </View>
                    </View>

                    {adventuresCompletedToday > 0 && (
                      <Text style={styles.dailyCountNote}>
                        {adventuresCompletedToday === 1
                          ? '1 Whit Storybook read today!'
                          : `${adventuresCompletedToday} Whit Storybooks read today!`}
                      </Text>
                    )}
                  </View>
                </>
              ) : (
                /* ACTIVE CHAPTER SPREAD (PAGES 1, 2, OR 3) */
                activePageStop &&
                activePageMeta &&
                activePageBeat && (
                  <>
                    {/* LEFT PAGE: Illustrated Watercolor Story Scene + Short 2-Line Picture-Book Story */}
                    <View style={[styles.bookPage, styles.leftPage]}>
                      <PageCornerFlourish corner="tl" />
                      <PageCornerFlourish corner="bl" />
                      <View style={styles.leftSpineShade} pointerEvents="none" />

                      <View style={styles.pageTopMetaRow}>
                        <View style={styles.chapterPill}>
                          <Text style={styles.chapterPillText}>
                            {activePageBeat.chapterTag}
                          </Text>
                        </View>
                        {renderReadAloudPill()}
                      </View>

                      {renderIllustratedScene(
                        activePageBeat.backdropKey,
                        activePageBeat.friendAnimal,
                        activePageBeat.friendName,
                        isTabletLandscape ? 218 : 254
                      )}

                      {renderStoryProse(
                        activePageBeat.storyLine,
                        isDisplayedPageDone
                          ? activePageBeat.doneLine
                          : activePageBeat.promptLine
                      )}

                      <View style={styles.pageFooterRow}>
                        {displayedPage > 0 ? (
                          <Pressable
                            onPress={() => handleTurnToPage(displayedPage - 1)}
                            accessibilityRole="button"
                            accessibilityLabel="Turn back to previous page"
                            style={styles.pageCornerNav}
                          >
                            <Text style={styles.pageCornerNavText}>
                              ← Page {displayedPage}
                            </Text>
                          </Pressable>
                        ) : (
                          <Text style={styles.pageNumberMuted}>
                            Page {displayedPage + 1}
                          </Text>
                        )}
                      </View>
                    </View>

                    {/* Center Stitched Spine Crease */}
                    <View style={styles.centerSpineCrease} pointerEvents="none" />

                    {/* RIGHT PAGE: Page Bookmark Stepper + Illustrated Game Portal + Giant Play CTA */}
                    <View style={[styles.bookPage, styles.rightPage]}>
                      <PageCornerFlourish corner="tr" />
                      <PageCornerFlourish corner="br" />
                      <View style={styles.rightSpineShade} pointerEvents="none" />

                      <View style={styles.pageTopMetaRow}>
                        {renderPageBookmarkBar()}
                      </View>

                      {/* Framed Watercolor Game Pop-Up Window */}
                      <TactileButton
                        onPress={
                          isDisplayedPageCurrent
                            ? launchCurrentAdventureStop
                            : () => handleTurnToPage(currentTargetPage)
                        }
                        accessibilityLabel={
                          isDisplayedPageCurrent
                            ? `Play ${activePageMeta.title}`
                            : `Turn to Page ${currentTargetPage + 1}`
                        }
                        style={styles.gamePortalWrap}
                      >
                        <View
                          style={[
                            styles.gamePortalCard,
                            {
                              backgroundColor: activePageMeta.plaqueBg,
                              borderColor: isDisplayedPageDone
                                ? '#2E7D3B'
                                : activePageMeta.plaqueBorder,
                            },
                          ]}
                        >
                          {activePageStop.isFreeSample && !isDisplayedPageDone && (
                            <View style={styles.samplePill}>
                              <StoryIcon name="gift" size={12} />
                              <Text style={styles.samplePillText}>Free Try</Text>
                            </View>
                          )}

                          <View
                            style={[
                              styles.gamePortalArtBox,
                              isTabletLandscape && { height: 186 },
                            ]}
                          >
                            <Image
                              source={STORYBOOK_GAME_ICONS[activePageStop.gameId]}
                              style={styles.fillImg}
                              resizeMode="cover"
                            />
                            <View style={styles.thumbSheen} pointerEvents="none" />
                            {isDisplayedPageDone && (
                              <View style={styles.doneStampOverlay}>
                                <View style={styles.doneStampBadge}>
                                  <StarIcon size={28} filled />
                                  <Text style={styles.doneStampText}>DONE!</Text>
                                </View>
                              </View>
                            )}
                          </View>

                          <View style={styles.gamePortalLabelRow}>
                            <Text style={styles.gamePortalTitle} numberOfLines={1}>
                              {activePageMeta.title}
                            </Text>
                            {isDisplayedPageDone && (
                              <View style={styles.gamePortalRolePill}>
                                <Text style={styles.gamePortalRoleText}>
                                  COMPLETE!
                                </Text>
                              </View>
                            )}
                          </View>
                        </View>
                      </TactileButton>

                      {/* Primary Action: Play This Page's Game OR Turn Forward to Active Page */}
                      <Animated.View
                        style={[
                          styles.rightCtaWrap,
                          { transform: [{ scale: ctaPulse }] },
                        ]}
                      >
                        <TactileButton
                          onPress={
                            isDisplayedPageCurrent
                              ? launchCurrentAdventureStop
                              : () => handleTurnToPage(currentTargetPage)
                          }
                          accessibilityLabel={
                            isDisplayedPageCurrent
                              ? `Play ${activePageMeta.title}`
                              : `Turn to Page ${currentTargetPage + 1}`
                          }
                          style={{ width: '100%' }}
                        >
                          <View
                            style={[
                              styles.primaryCta,
                              !isDisplayedPageCurrent && styles.turnForwardCta,
                            ]}
                          >
                            <View style={styles.primaryCtaSheen} pointerEvents="none" />
                            <View style={styles.ctaPlayMedallion}>
                              <PlayNextIcon size={19} color={COLORS.woodDark} />
                            </View>
                            <Text style={styles.primaryCtaText} numberOfLines={1}>
                              {isDisplayedPageCurrent
                                ? `Play ${activePageMeta.title}!`
                                : isFinished
                                ? 'Turn to The End!'
                                : `Turn to Page ${currentTargetPage + 1}!`}
                            </Text>
                          </View>
                        </TactileButton>
                      </Animated.View>

                      <View style={styles.pageFooterRowRight}>
                        {displayedPage < currentTargetPage ? (
                          <Pressable
                            onPress={() => handleTurnToPage(displayedPage + 1)}
                            accessibilityRole="button"
                            accessibilityLabel="Turn to next page"
                            style={styles.pageCornerNav}
                          >
                            <Text style={styles.pageCornerNavText}>
                              {displayedPage + 1 >= activeAdventure.stops.length
                                ? 'The End →'
                                : `Page ${displayedPage + 2} →`}
                            </Text>
                          </Pressable>
                        ) : (
                          <Text style={styles.pageNumberMuted}>
                            {displayedPage < 2
                              ? `Next: Page ${displayedPage + 2}`
                              : 'Next: Treasure Finale!'}
                          </Text>
                        )}
                      </View>
                    </View>
                  </>
                )
              )}

              {/* PHYSICAL SPINE-HINGED PARCHMENT PAGE-TURN OVERLAY */}
              {isTurning && (
                <View style={styles.pageTurnOverlay} pointerEvents="none">
                  {/* Dynamic Spine Shadow Sweep */}
                  <Animated.View
                    style={[
                      styles.spineTurnShadow,
                      { opacity: turnShadowOpacity },
                    ]}
                  />
                  {/* Right Half Folding Inward to Spine */}
                  <Animated.View
                    style={[
                      styles.turningLeafRight,
                      {
                        width: halfW,
                        left: halfW,
                        opacity: rightLeafOpacity,
                        transform: [
                          { translateX: rightLeafTranslateX },
                          { scaleX: rightLeafScaleX },
                        ],
                      },
                    ]}
                  >
                    <View style={styles.turningLeafLines}>
                      <View style={styles.turningFakeLineWide} />
                      <View style={styles.turningFakeLineMed} />
                      <View style={styles.turningFakeLineShort} />
                    </View>
                  </Animated.View>
                  {/* Left Half Unfolding Outward from Spine */}
                  <Animated.View
                    style={[
                      styles.turningLeafLeft,
                      {
                        width: halfW,
                        left: 0,
                        opacity: leftLeafOpacity,
                        transform: [
                          { translateX: leftLeafTranslateX },
                          { scaleX: leftLeafScaleX },
                        ],
                      },
                    ]}
                  >
                    <View style={styles.turningLeafLines}>
                      <View style={styles.turningFakeLineWide} />
                      <View style={styles.turningFakeLineMed} />
                    </View>
                  </Animated.View>
                </View>
              )}
            </View>
          </Animated.View>
        </View>
      ) : (
        /* VIEW 3: PHONE SINGLE-PAGE PICTURE BOOK */
        <ScrollView
          style={{ flex: 1, width: '100%' }}
          contentContainerStyle={styles.phoneScroll}
          showsVerticalScrollIndicator={false}
        >
          <View
            style={[
              styles.phoneHardcoverBinding,
              {
                backgroundColor: activeBook.spineColor,
                borderColor: activeBook.spineDark,
              },
            ]}
          >
            <View style={styles.phoneRightPaperStack} pointerEvents="none" />
            <View
              style={styles.phoneParchmentPage}
              onLayout={(e) => {
                const w = e.nativeEvent.layout.width;
                if (w > 200) setSpreadWidth(w);
              }}
            >
              <PageCornerFlourish corner="tl" />
              <PageCornerFlourish corner="tr" />
              <PageCornerFlourish corner="bl" />
              <PageCornerFlourish corner="br" />

              {isViewingFinale ? (
                /* PHONE "THE END!" GOLDEN PAGE */
                <View style={styles.phoneContentStack}>
                  <View style={styles.phoneTopRow}>
                    <View style={styles.phoneMetaLeftRow}>
                      <View style={styles.finalePageRibbon}>
                        <StoryIcon name="medal" size={16} />
                        <Text style={styles.finalePageRibbonText}>THE END!</Text>
                        <StoryIcon name="sparkle" size={15} />
                      </View>
                      {renderReadAloudPill(true)}
                    </View>
                    {renderPageBookmarkBar()}
                  </View>

                  <View style={styles.finaleWhitCenter}>
                    <Animated.View
                      pointerEvents="none"
                      style={[
                        styles.sunburstWrap,
                        { width: 158, height: 158, transform: [{ rotate: sunRotate }] },
                      ]}
                    >
                      <FinaleSunburstSvg size={158} />
                    </Animated.View>
                    <WhitMascot
                      mood="cheer"
                      size={128}
                      interactive
                      onPress={() => setBurstTick(Date.now())}
                    />
                  </View>

                  {renderStoryProse(STORY_FINALE_LINE_1, STORY_FINALE_LINE_2, true)}

                  <View style={styles.bonusStarsPill}>
                    <View style={styles.bonusChestMini}>
                      <Image
                        source={STORYBOOK_ASSETS.iconToybox}
                        style={styles.fillImg}
                        resizeMode="cover"
                      />
                    </View>
                    <StarIcon size={20} filled />
                    <StarIcon size={20} filled />
                    <Text style={styles.bonusStarsText}>+2 Bonus Stars!</Text>
                  </View>

                  {activeAdventure.bonusSticker && (
                    <View style={styles.bonusStickerCard}>
                      <ZooExhibitAnimalSvg
                        animal={activeAdventure.bonusSticker as ExhibitAnimalKind}
                        size={42}
                      />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.stickerEyebrow}>NEW ZOO FRIEND!</Text>
                        <Text style={styles.rewardTitle} numberOfLines={1}>
                          {getAnimalDisplayName(activeAdventure.bonusSticker)} Joined!
                        </Text>
                      </View>
                    </View>
                  )}

                  {unlockedHatMeta && (
                    <View style={styles.bonusHatCard}>
                      <WhitAccessorySvg accessory={unlockedHatMeta.id} size={36} />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.hatEyebrow}>NEW HAT UNLOCKED!</Text>
                        <Text style={styles.rewardTitle} numberOfLines={1}>
                          {unlockedHatMeta.label}
                        </Text>
                      </View>
                      <TactileButton onPress={handleWearNewHat}>
                        <View
                          style={[
                            styles.wearBtn,
                            wearingUnlockedHat && styles.wearBtnOn,
                          ]}
                        >
                          <Text style={styles.wearBtnText}>
                            {wearingUnlockedHat ? 'On!' : 'Wear It!'}
                          </Text>
                        </View>
                      </TactileButton>
                    </View>
                  )}

                  <Animated.View style={{ width: '100%', transform: [{ scale: ctaPulse }] }}>
                    <TactileButton
                      onPress={startNewAdventureFromFinale}
                      accessibilityLabel="Read a new book"
                      style={{ width: '100%' }}
                    >
                      <View style={styles.primaryCta}>
                        <View style={styles.primaryCtaSheen} pointerEvents="none" />
                        <View style={styles.ctaPlayMedallion}>
                          <PlayNextIcon size={18} color={COLORS.woodDark} />
                        </View>
                        <Text style={styles.primaryCtaText}>Back to Bookshelf!</Text>
                      </View>
                    </TactileButton>
                  </Animated.View>
                </View>
              ) : (
                /* PHONE ACTIVE STORY PAGE */
                activePageStop &&
                activePageMeta &&
                activePageBeat && (
                  <View style={styles.phoneContentStack}>
                    <View style={styles.phoneTopRow}>
                      <View style={styles.phoneMetaLeftRow}>
                        <View style={styles.chapterPill}>
                          <Text style={styles.chapterPillText}>
                            PAGE {displayedPage + 1} OF 3
                          </Text>
                        </View>
                        {renderReadAloudPill(true)}
                      </View>
                      {renderPageBookmarkBar()}
                    </View>

                    {renderIllustratedScene(
                      activePageBeat.backdropKey,
                      activePageBeat.friendAnimal,
                      activePageBeat.friendName,
                      212,
                      true
                    )}

                    {renderStoryProse(
                      activePageBeat.storyLine,
                      isDisplayedPageDone
                        ? activePageBeat.doneLine
                        : activePageBeat.promptLine,
                      true
                    )}

                    {activePageStop.isFreeSample && !isDisplayedPageDone && (
                      <View style={styles.phoneSampleTagRow}>
                        <View style={styles.phoneSampleTag}>
                          <StoryIcon name="gift" size={12} />
                          <Text style={styles.phoneSampleTagText}>Daily Free Try</Text>
                        </View>
                      </View>
                    )}

                    <Animated.View style={{ width: '100%', transform: [{ scale: ctaPulse }] }}>
                      <TactileButton
                        onPress={
                          isDisplayedPageCurrent
                            ? launchCurrentAdventureStop
                            : () => handleTurnToPage(currentTargetPage)
                        }
                        accessibilityLabel={
                          isDisplayedPageCurrent
                            ? `Play ${activePageMeta.title}`
                            : `Turn to Page ${currentTargetPage + 1}`
                        }
                        style={{ width: '100%' }}
                      >
                        <View
                          style={[
                            styles.primaryCta,
                            !isDisplayedPageCurrent && styles.turnForwardCta,
                          ]}
                        >
                          <View style={styles.primaryCtaSheen} pointerEvents="none" />
                          <View style={styles.ctaPlayMedallion}>
                            <PlayNextIcon size={18} color={COLORS.woodDark} />
                          </View>
                          <Text style={styles.primaryCtaText} numberOfLines={1}>
                            {isDisplayedPageCurrent
                              ? `Play ${activePageMeta.title}!`
                              : isFinished
                              ? 'Turn to The End!'
                              : `Turn to Page ${currentTargetPage + 1}!`}
                          </Text>
                        </View>
                      </TactileButton>
                    </Animated.View>
                  </View>
                )
              )}

              {/* Phone Spine-Hinged Page-Turn Sheet */}
              {isTurning && (
                <Animated.View
                  pointerEvents="none"
                  style={[
                    styles.phoneTurningSheet,
                    {
                      opacity: phoneLeafOpacity,
                      transform: [
                        { translateX: phoneLeafTranslateX },
                        { scaleX: phoneLeafScaleX },
                      ],
                    },
                  ]}
                />
              )}
            </View>
          </View>
        </ScrollView>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: '100%',
    maxWidth: 1180,
    alignSelf: 'center',
  },
  containerTablet: {
    paddingBottom: 10,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 6,
    gap: 8,
    zIndex: 30,
  },
  topBarTablet: {
    paddingHorizontal: 26,
    paddingTop: 12,
    paddingBottom: 6,
    gap: 14,
  },
  homeBtn: {
    backgroundColor: COLORS.papaya,
    borderWidth: 3,
    borderColor: COLORS.woodDark,
    borderBottomWidth: 5,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#4A3525',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.18,
    shadowRadius: 6,
    elevation: 5,
  },
  muteBtn: {
    backgroundColor: COLORS.cream,
    borderWidth: 3,
    borderColor: COLORS.woodDark,
    borderBottomWidth: 5,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#4A3525',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.16,
    shadowRadius: 6,
    elevation: 5,
  },
  topRightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  shuffleBtn: {
    height: 46,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: COLORS.woodPale,
    borderWidth: 3,
    borderColor: COLORS.woodDark,
    borderBottomWidth: 5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  shuffleBtnTablet: {
    height: 56,
    paddingHorizontal: 16,
    borderRadius: 20,
  },
  shuffleBtnText: {
    fontSize: 14,
    fontWeight: '900',
    color: COLORS.woodDark,
  },
  titleBarPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#C58442',
    borderRadius: 24,
    borderWidth: 3.5,
    borderColor: '#563417',
    borderBottomWidth: 7,
    paddingHorizontal: 14,
    paddingVertical: 7,
    maxWidth: 490,
    position: 'relative',
    shadowColor: '#3A210D',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.24,
    shadowRadius: 7,
    elevation: 6,
  },
  titleBarPillTablet: {
    paddingHorizontal: 22,
    paddingVertical: 9,
    gap: 11,
    borderRadius: 26,
  },
  titleBarPillTwilight: {
    backgroundColor: '#313B7A',
    borderColor: '#1B214D',
  },
  headerSealsText: {
    fontSize: 12.5,
    fontWeight: '900',
    color: '#6B421B',
  },
  coverTwilightWash: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(20, 26, 72, 0.44)',
  },
  coverTitleCartoucheTwilight: {
    backgroundColor: 'rgba(26, 33, 82, 0.9)',
    borderColor: '#F6CF62',
  },
  titleBarSheen: {
    position: 'absolute',
    top: 3,
    left: 18,
    right: 18,
    height: 9,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 240, 206, 0.3)',
  },
  titleBarRivetL: {
    position: 'absolute',
    left: 7,
    top: '50%',
    marginTop: -4,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FFE084',
    borderWidth: 1.5,
    borderColor: '#6B421B',
  },
  titleBarRivetR: {
    position: 'absolute',
    right: 7,
    top: '50%',
    marginTop: -4,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FFE084',
    borderWidth: 1.5,
    borderColor: '#6B421B',
  },
  titleBarText: {
    fontSize: 14.5,
    fontWeight: '900',
    color: '#FFFDF5',
    flexShrink: 1,
    textShadowColor: '#593315',
    textShadowOffset: { width: 0, height: 1.5 },
    textShadowRadius: 1,
  },
  titleBarTextTablet: {
    fontSize: 19,
  },
  headerStarsTrack: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#FFF9DF',
    borderRadius: 999,
    borderWidth: 2,
    borderColor: '#6B421B',
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  fillImg: {
    width: '100%',
    height: '100%',
  },
  fillImgAbs: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
  },
  /* CLOSED CLOTHBOUND HARDCOVER STORYBOOK COVER */
  coverStage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingBottom: 18,
  },
  closedBookOuter: {
    width: '100%',
    maxWidth: 344,
    height: 492,
    position: 'relative',
    paddingRight: 11,
    paddingBottom: 8,
  },
  closedBookOuterTablet: {
    maxWidth: 446,
    height: 610,
    paddingRight: 14,
    paddingBottom: 10,
  },
  closedBookOuterLandscape: {
    maxWidth: 420,
    height: 560,
  },
  closedBookPageStack: {
    position: 'absolute',
    top: 10,
    right: 0,
    bottom: 2,
    left: 18,
    backgroundColor: '#F7ECD2',
    borderTopRightRadius: 22,
    borderBottomRightRadius: 22,
    borderBottomLeftRadius: 16,
    borderWidth: 3,
    borderColor: '#6B4620',
    justifyContent: 'space-evenly',
    paddingVertical: 14,
    shadowColor: '#241408',
    shadowOffset: { width: 6, height: 12 },
    shadowOpacity: 0.34,
    shadowRadius: 18,
    elevation: 14,
  },
  pageEdgeRule: {
    height: 1.5,
    backgroundColor: 'rgba(166, 129, 72, 0.32)',
    width: '100%',
  },
  closedBookCoverShell: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#1F532E',
    borderTopLeftRadius: 12,
    borderBottomLeftRadius: 12,
    borderTopRightRadius: 24,
    borderBottomRightRadius: 24,
    borderWidth: 4,
    borderColor: '#12331B',
    overflow: 'hidden',
    shadowColor: '#1A0E06',
    shadowOffset: { width: 4, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 10,
  },
  closedBookSpine: {
    width: 24,
    backgroundColor: '#184224',
    borderRightWidth: 3,
    borderRightColor: '#0F2A16',
    justifyContent: 'space-evenly',
    alignItems: 'center',
    paddingVertical: 32,
  },
  spineGoldBand: {
    width: '100%',
    height: 6,
    backgroundColor: '#E5BC5B',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#8B621A',
    opacity: 0.9,
  },
  closedBookFrontFace: {
    flex: 1,
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 18,
    overflow: 'hidden',
  },
  coverGoldInnerFrame: {
    position: 'absolute',
    top: 10,
    left: 10,
    right: 10,
    bottom: 10,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: 'rgba(255, 224, 126, 0.72)',
  },
  coverTitleCartouche: {
    width: '94%',
    backgroundColor: 'rgba(255, 250, 232, 0.94)',
    borderRadius: 18,
    borderWidth: 2.5,
    borderColor: '#C48A26',
    borderBottomWidth: 5,
    paddingHorizontal: 10,
    paddingVertical: 8,
    alignItems: 'center',
    shadowColor: '#2B180A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.22,
    shadowRadius: 6,
    elevation: 5,
  },
  coverSeriesEyebrow: {
    fontSize: 9,
    fontWeight: '900',
    color: '#9C6214',
    letterSpacing: 1,
    marginBottom: 2,
  },
  coverBookTitle: {
    fontSize: 19.5,
    fontWeight: '900',
    color: COLORS.woodDark,
    fontFamily: STORY_SERIF,
    textAlign: 'center',
  },
  coverWhitCenter: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: -6,
  },
  coverStampRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 249, 230, 0.9)',
    borderRadius: 999,
    borderWidth: 2,
    borderColor: '#D4A143',
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  coverMiniStamp: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#7A4D23',
    overflow: 'hidden',
    backgroundColor: '#FFF9EC',
  },
  coverChestStamp: {
    borderColor: '#C48116',
  },
  coverStampDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: '#C48A26',
  },
  openBookBtnWrap: {
    width: '86%',
  },
  openBookBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: '#F7CE52',
    borderRadius: 999,
    borderWidth: 3.5,
    borderColor: '#6E3F12',
    borderBottomWidth: 7,
    paddingVertical: 11,
    paddingHorizontal: 20,
    position: 'relative',
    shadowColor: '#2B1808',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 7,
  },
  openBookBtnText: {
    fontSize: 18,
    fontWeight: '900',
    color: COLORS.woodDark,
    letterSpacing: 0.3,
  },
  /* OPEN TWO-PAGE PICTURE BOOK SPREAD (TABLET) */
  spreadStageOuter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
    paddingBottom: 12,
  },
  hardcoverBinding: {
    width: '100%',
    maxWidth: 970,
    backgroundColor: '#245932',
    borderRadius: 30,
    borderWidth: 4,
    borderColor: '#13331B',
    borderBottomWidth: 11,
    paddingHorizontal: 13,
    paddingVertical: 10,
    position: 'relative',
    shadowColor: '#1E1108',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.32,
    shadowRadius: 18,
    elevation: 14,
  },
  hardcoverBindingLandscape: {
    paddingVertical: 9,
  },
  leftPaperStack: {
    position: 'absolute',
    left: 6,
    top: 15,
    bottom: 13,
    width: 9,
    backgroundColor: '#EFE1C0',
    borderTopLeftRadius: 14,
    borderBottomLeftRadius: 14,
    borderWidth: 1.5,
    borderColor: '#9C7A46',
  },
  rightPaperStack: {
    position: 'absolute',
    right: 6,
    top: 15,
    bottom: 13,
    width: 9,
    backgroundColor: '#EFE1C0',
    borderTopRightRadius: 14,
    borderBottomRightRadius: 14,
    borderWidth: 1.5,
    borderColor: '#9C7A46',
  },
  ribbonBookmarkTop: {
    position: 'absolute',
    top: -6,
    left: '50%',
    marginLeft: -10,
    width: 20,
    height: 18,
    backgroundColor: '#C9443A',
    borderTopLeftRadius: 5,
    borderTopRightRadius: 5,
    borderWidth: 2,
    borderColor: '#6D1D17',
    zIndex: 45,
  },
  ribbonBookmarkTail: {
    position: 'absolute',
    bottom: -14,
    left: '50%',
    marginLeft: -9,
    width: 18,
    height: 20,
    backgroundColor: '#C9443A',
    borderBottomLeftRadius: 4,
    borderBottomRightRadius: 4,
    borderWidth: 2,
    borderColor: '#6D1D17',
    zIndex: 45,
  },
  openSpreadBox: {
    width: '100%',
    flexDirection: 'row',
    backgroundColor: '#FFFBF0',
    borderRadius: 20,
    borderWidth: 2.5,
    borderColor: '#8B622D',
    overflow: 'hidden',
    position: 'relative',
  },
  bookPage: {
    flex: 1,
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: '#FFFBF0',
    position: 'relative',
    justifyContent: 'space-between',
    gap: 10,
  },
  leftPage: {
    paddingRight: 22,
  },
  rightPage: {
    paddingLeft: 22,
  },
  leftSpineShade: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    width: 20,
    backgroundColor: 'rgba(128, 86, 36, 0.11)',
  },
  rightSpineShade: {
    position: 'absolute',
    top: 0,
    left: 0,
    bottom: 0,
    width: 20,
    backgroundColor: 'rgba(128, 86, 36, 0.09)',
  },
  centerSpineCrease: {
    width: 3,
    backgroundColor: 'rgba(94, 58, 22, 0.36)',
  },
  pageTopMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    zIndex: 6,
  },
  chapterPill: {
    backgroundColor: '#FFF2C6',
    borderRadius: 999,
    borderWidth: 1.8,
    borderColor: '#CFA049',
    paddingHorizontal: 11,
    paddingVertical: 4,
  },
  chapterPillText: {
    fontSize: 10.5,
    fontWeight: '900',
    color: '#7D4D14',
    letterSpacing: 0.6,
  },
  pageVoiceBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FFF4D2',
    borderWidth: 2,
    borderColor: '#C48F3A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  readAloudBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FFF4D2',
    borderRadius: 999,
    borderWidth: 2,
    borderColor: '#C48F3A',
    borderBottomWidth: 3.5,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  readAloudBtnCompact: {
    width: 30,
    height: 30,
    paddingHorizontal: 0,
    paddingVertical: 0,
    justifyContent: 'center',
  },
  readAloudBtnActive: {
    backgroundColor: '#FFE074',
    borderColor: '#A8620B',
  },
  readAloudText: {
    fontSize: 11.5,
    fontWeight: '900',
    color: COLORS.woodDark,
  },
  readAloudTextActive: {
    color: '#6E3E05',
  },
  phoneMetaLeftRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  /* Interactive Bookmark Stepper on Right Page */
  bookmarkBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F5E7C6',
    borderRadius: 999,
    borderWidth: 1.8,
    borderColor: '#C99E57',
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  bookmarkChip: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#FFFDF5',
    borderWidth: 2,
    borderColor: '#A87D3E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bookmarkChipDone: {
    backgroundColor: '#3E9D4C',
    borderColor: '#1E5B2A',
  },
  bookmarkChipCurrent: {
    backgroundColor: '#FFE066',
    borderColor: COLORS.woodDark,
  },
  bookmarkChipShowing: {
    borderWidth: 2.8,
    borderColor: '#7A3E0A',
    transform: [{ scale: 1.1 }],
  },
  bookmarkChipLocked: {
    opacity: 0.45,
  },
  bookmarkChipNum: {
    fontSize: 11.5,
    fontWeight: '900',
    color: COLORS.woodDark,
  },
  bookmarkChipNumShowing: {
    color: COLORS.woodDark,
  },
  bookmarkConnector: {
    width: 8,
    height: 2,
    backgroundColor: '#C49A55',
    borderRadius: 1,
  },
  bookmarkTreasureChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#FFF8DF',
    borderRadius: 999,
    borderWidth: 1.8,
    borderColor: '#C49540',
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    opacity: 0.65,
  },
  bookmarkTreasureReady: {
    backgroundColor: '#FFE066',
    borderColor: COLORS.woodDark,
    opacity: 1,
  },
  bookmarkTreasureText: {
    fontSize: 10.5,
    fontWeight: '900',
    color: COLORS.woodDark,
  },
  /* Illustrated Story Scene Frame (Left Page) */
  sceneFrameOuter: {
    width: '100%',
    borderRadius: 22,
    borderWidth: 3,
    borderColor: '#B5833B',
    borderBottomWidth: 5,
    backgroundColor: '#E8CFA0',
    padding: 4,
    shadowColor: '#4A2B12',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.16,
    shadowRadius: 6,
    elevation: 4,
  },
  sceneFrameInner: {
    flex: 1,
    borderRadius: 16,
    overflow: 'hidden',
    position: 'relative',
    justifyContent: 'flex-end',
  },
  sceneSoftWarmth: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255, 249, 226, 0.12)',
  },
  sceneActorsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-evenly',
    paddingBottom: 8,
    paddingHorizontal: 8,
    zIndex: 5,
  },
  sceneActorWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  actorShadow: {
    position: 'absolute',
    bottom: 2,
    width: '72%',
    height: 12,
    borderRadius: 999,
    backgroundColor: 'rgba(68, 40, 14, 0.25)',
  },
  burstOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 25,
  },
  /* Classic Illustrated Drop-Cap Storybook Prose */
  storyCopyBox: {
    backgroundColor: 'rgba(255, 247, 224, 0.88)',
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: 'rgba(196, 152, 74, 0.48)',
    paddingHorizontal: 14,
    paddingVertical: 11,
    gap: 6,
  },
  storyCopyBoxCompact: {
    paddingHorizontal: 11,
    paddingVertical: 9,
    gap: 4,
  },
  storyCopyBoxNarrating: {
    backgroundColor: 'rgba(255, 245, 206, 0.96)',
    borderColor: '#C98A24',
  },
  inlineDropCap: {
    fontSize: 26,
    lineHeight: 26,
    fontWeight: '900',
    color: '#B56B0C',
    fontFamily: STORY_SERIF,
  },
  inlineDropCapCompact: {
    fontSize: 22,
    lineHeight: 22,
  },
  storyLeadText: {
    fontSize: 16.5,
    lineHeight: 23,
    fontWeight: '700',
    color: COLORS.woodDark,
    fontFamily: STORY_SERIF,
  },
  storyLeadTextCompact: {
    fontSize: 14.5,
    lineHeight: 20,
  },
  storyPromptText: {
    fontSize: 14.5,
    lineHeight: 20,
    fontWeight: '900',
    color: '#2B6E36',
  },
  storyPromptTextCompact: {
    fontSize: 13,
    lineHeight: 17.5,
  },
  pageFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  pageFooterRowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  pageNumberMuted: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#9C7B4A',
    fontFamily: STORY_SERIF,
  },
  pageCornerNav: {
    backgroundColor: '#F5E7C6',
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: '#C49A55',
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  pageCornerNavText: {
    fontSize: 11.5,
    fontWeight: '900',
    color: COLORS.woodDark,
  },
  /* Right Page Game Portal Card */
  gamePortalWrap: {
    width: '100%',
  },
  gamePortalCard: {
    width: '100%',
    borderRadius: 24,
    borderWidth: 3.5,
    borderBottomWidth: 8,
    padding: 10,
    gap: 8,
    position: 'relative',
    shadowColor: '#2B1F14',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 6,
  },
  samplePill: {
    position: 'absolute',
    top: -10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFE47A',
    borderWidth: 2.2,
    borderColor: COLORS.woodDark,
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 3,
    zIndex: 12,
  },
  samplePillText: {
    fontSize: 11,
    fontWeight: '900',
    color: COLORS.woodDark,
  },
  gamePortalArtBox: {
    width: '100%',
    height: 222,
    borderRadius: 16,
    borderWidth: 2.5,
    borderColor: 'rgba(74, 53, 37, 0.26)',
    overflow: 'hidden',
    backgroundColor: '#FFF9EC',
    position: 'relative',
  },
  thumbSheen: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 16,
    backgroundColor: 'rgba(255, 253, 240, 0.2)',
  },
  doneStampOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(255, 250, 224, 0.36)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneStampBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 248, 212, 0.96)',
    borderRadius: 999,
    borderWidth: 3,
    borderColor: '#2E7D3B',
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  doneStampText: {
    fontSize: 16,
    fontWeight: '900',
    color: '#1E5E2A',
  },
  gamePortalLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 4,
  },
  gamePortalTitle: {
    fontSize: 19,
    fontWeight: '900',
    color: COLORS.ink,
    flexShrink: 1,
  },
  gamePortalRolePill: {
    backgroundColor: 'rgba(255, 251, 236, 0.88)',
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: 'rgba(122, 77, 35, 0.32)',
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  gamePortalRoleText: {
    fontSize: 10.5,
    fontWeight: '900',
    color: '#7A4C1E',
  },
  rightCtaWrap: {
    width: '100%',
  },
  primaryCta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: '#F7CE52',
    borderRadius: 999,
    borderWidth: 3.5,
    borderColor: '#6E3F12',
    borderBottomWidth: 8,
    paddingVertical: 11,
    paddingHorizontal: 18,
    position: 'relative',
    shadowColor: '#2B1808',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.26,
    shadowRadius: 8,
    elevation: 8,
  },
  turnForwardCta: {
    backgroundColor: '#E8B872',
    borderColor: '#563417',
  },
  primaryCtaSheen: {
    position: 'absolute',
    top: 3,
    left: 20,
    right: 20,
    height: 11,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 252, 232, 0.42)',
  },
  ctaPlayMedallion: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#FFF9E8',
    borderWidth: 2.5,
    borderColor: COLORS.woodDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryCtaText: {
    fontSize: 17.5,
    fontWeight: '900',
    color: COLORS.woodDark,
    letterSpacing: 0.2,
    flexShrink: 1,
  },
  /* SPINE-HINGED PARCHMENT PAGE-TURN OVERLAY */
  pageTurnOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 60,
    overflow: 'hidden',
  },
  spineTurnShadow: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: '50%',
    marginLeft: -22,
    width: 44,
    backgroundColor: '#5C3A16',
  },
  turningLeafRight: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    backgroundColor: '#FFF7E0',
    borderLeftWidth: 2,
    borderLeftColor: 'rgba(138, 94, 42, 0.35)',
    borderRightWidth: 3,
    borderRightColor: '#CFA86E',
    justifyContent: 'center',
    paddingHorizontal: 26,
  },
  turningLeafLeft: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    backgroundColor: '#FAF0D4',
    borderRightWidth: 2,
    borderRightColor: 'rgba(138, 94, 42, 0.35)',
    borderLeftWidth: 3,
    borderLeftColor: '#CFA86E',
    justifyContent: 'center',
    paddingHorizontal: 26,
  },
  turningLeafLines: {
    gap: 14,
    opacity: 0.35,
  },
  turningFakeLineWide: {
    height: 10,
    borderRadius: 5,
    backgroundColor: '#C9A46B',
    width: '86%',
  },
  turningFakeLineMed: {
    height: 10,
    borderRadius: 5,
    backgroundColor: '#C9A46B',
    width: '68%',
  },
  turningFakeLineShort: {
    height: 10,
    borderRadius: 5,
    backgroundColor: '#C9A46B',
    width: '46%',
  },
  /* THE END! FINALE SPREAD ELEMENTS */
  finalePageRibbon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFE47A',
    borderRadius: 999,
    borderWidth: 2.5,
    borderColor: COLORS.woodDark,
    borderBottomWidth: 4.5,
    paddingHorizontal: 14,
    paddingVertical: 5,
  },
  finalePageRibbonText: {
    fontSize: 15,
    fontWeight: '900',
    color: COLORS.woodDark,
    fontFamily: STORY_SERIF,
    letterSpacing: 0.6,
  },
  finaleWhitCenter: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
  },
  sunburstWrap: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  finaleRewardsStack: {
    gap: 9,
  },
  bonusStarsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#FFF3C4',
    borderRadius: 20,
    borderWidth: 2.5,
    borderColor: '#D99114',
    borderBottomWidth: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  bonusChestMini: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#A96B2C',
    overflow: 'hidden',
    backgroundColor: '#FFF9EC',
  },
  bonusStarsText: {
    fontSize: 16,
    fontWeight: '900',
    color: COLORS.woodDark,
  },
  bonusStickerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#EBF8E5',
    borderRadius: 20,
    borderWidth: 2.5,
    borderColor: '#5EA85C',
    borderBottomWidth: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  bonusHatCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FFF2DC',
    borderRadius: 20,
    borderWidth: 2.5,
    borderColor: '#D4943A',
    borderBottomWidth: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  eyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 1,
  },
  stickerEyebrow: {
    fontSize: 10,
    fontWeight: '900',
    color: '#2B6E36',
    letterSpacing: 0.4,
  },
  hatEyebrow: {
    fontSize: 10,
    fontWeight: '900',
    color: '#A15B12',
    letterSpacing: 0.4,
  },
  rewardTitle: {
    fontSize: 14.5,
    fontWeight: '900',
    color: COLORS.woodDark,
  },
  wearBtn: {
    backgroundColor: '#FFE066',
    borderWidth: 2.5,
    borderColor: COLORS.woodDark,
    borderBottomWidth: 4,
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 5,
  },
  wearBtnOn: {
    backgroundColor: '#C5F0C8',
    borderColor: '#256B34',
  },
  wearBtnText: {
    fontSize: 12,
    fontWeight: '900',
    color: COLORS.woodDark,
  },
  trophyStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  trophyChip: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: '#FFF6DC',
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#D4A863',
    borderBottomWidth: 4,
    padding: 5,
    position: 'relative',
  },
  trophyThumbWrap: {
    width: '100%',
    height: 44,
    borderRadius: 9,
    overflow: 'hidden',
    marginBottom: 3,
  },
  trophyCheckDot: {
    position: 'absolute',
    top: 2,
    right: 2,
    width: 17,
    height: 17,
    borderRadius: 8.5,
    backgroundColor: '#3E9D4C',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  trophyLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.woodDark,
  },
  bonusTreatsSection: {
    width: '100%',
    alignItems: 'center',
    gap: 6,
  },
  bonusTreatsHeading: {
    fontSize: 12,
    fontWeight: '900',
    color: '#7A5428',
  },
  bonusTreatsRow: {
    width: '100%',
    flexDirection: 'row',
    gap: 7,
  },
  bonusTreatCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 16,
    borderWidth: 2.2,
    borderBottomWidth: 4.5,
    paddingVertical: 5,
    paddingHorizontal: 6,
  },
  bonusTreatThumb: {
    width: 30,
    height: 30,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: 'rgba(74, 53, 37, 0.25)',
    overflow: 'hidden',
    backgroundColor: '#FFF9EC',
  },
  bonusTreatTitle: {
    fontSize: 11.5,
    fontWeight: '900',
    color: COLORS.woodDark,
    flexShrink: 1,
  },
  dailyCountNote: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#8C5B1A',
    textAlign: 'center',
  },
  /* PHONE SINGLE-PAGE PICTURE BOOK */
  phoneScroll: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 12,
    paddingTop: 6,
    paddingBottom: 20,
  },
  phoneHardcoverBinding: {
    width: '100%',
    backgroundColor: '#245932',
    borderTopLeftRadius: 12,
    borderBottomLeftRadius: 12,
    borderTopRightRadius: 26,
    borderBottomRightRadius: 26,
    borderWidth: 3.5,
    borderColor: '#13331B',
    borderBottomWidth: 9,
    paddingLeft: 9,
    paddingRight: 13,
    paddingVertical: 8,
    position: 'relative',
    shadowColor: '#1E1108',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.28,
    shadowRadius: 12,
    elevation: 10,
  },
  phoneRightPaperStack: {
    position: 'absolute',
    right: 4,
    top: 13,
    bottom: 11,
    width: 10,
    backgroundColor: '#EFE1C0',
    borderTopRightRadius: 14,
    borderBottomRightRadius: 14,
    borderWidth: 1.5,
    borderColor: '#9C7A46',
  },
  phoneParchmentPage: {
    backgroundColor: '#FFFBF0',
    borderTopLeftRadius: 8,
    borderBottomLeftRadius: 8,
    borderTopRightRadius: 18,
    borderBottomRightRadius: 18,
    borderWidth: 2,
    borderColor: '#8B622D',
    paddingHorizontal: 16,
    paddingVertical: 18,
    position: 'relative',
    overflow: 'hidden',
  },
  phoneContentStack: {
    gap: 12,
    zIndex: 5,
  },
  phoneTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  phoneSampleTagRow: {
    alignItems: 'center',
  },
  phoneSampleTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FFE47A',
    borderRadius: 999,
    borderWidth: 2,
    borderColor: COLORS.woodDark,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  phoneSampleTagText: {
    fontSize: 11,
    fontWeight: '900',
    color: COLORS.woodDark,
  },
  phoneTurningSheet: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#FFF6DE',
    borderRightWidth: 3,
    borderRightColor: '#C49A55',
    zIndex: 50,
  },
});
