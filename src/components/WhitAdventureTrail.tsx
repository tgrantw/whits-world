import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Circle, Ellipse, Path, Polygon } from 'react-native-svg';
import { STORYBOOK_ASSETS, STORYBOOK_GAME_ICONS } from '../assets/assetMap';
import { useApp } from '../context/AppContext';
import { useResponsive } from '../hooks/useResponsive';
import { soundEngine } from '../services/sound';
import { COLORS, GAMES, getAnimalDisplayName } from '../theme';
import { ADVENTURE_BONUS_TREATS } from '../utils/adventureBuilder';
import { HomeIcon, PlayNextIcon, SoundIcon, StarIcon } from './JungleArt';
import { SnapBurst } from './SnapBurst';
import { StoryIcon } from './StorybookIcons';
import { TactileButton } from './TactileButton';
import { WHIT_ACCESSORIES, WhitAccessorySvg } from './WhitAccessories';
import { WhitMascot } from './WhitMascot';
import { ExhibitAnimalKind, ZooExhibitAnimalSvg } from './ZooExhibitAnimals';

/** Four warm brass corner studs embedded into the carved honey-oak wooden map frame */
const WoodFrameRivets: React.FC = React.memo(() => (
  <>
    <View style={[styles.woodRivet, styles.woodRivetTL]} pointerEvents="none" />
    <View style={[styles.woodRivet, styles.woodRivetTR]} pointerEvents="none" />
    <View style={[styles.woodRivet, styles.woodRivetBL]} pointerEvents="none" />
    <View style={[styles.woodRivet, styles.woodRivetBR]} pointerEvents="none" />
  </>
));

/** Flat-SVG golden sunburst rays behind Whit on the Grand Adventure Finale */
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

/** Winding storybook stepping-stone meadow trail SVG connecting the 3 horizontal stops on tablets */
const TabletTrailPathSvg: React.FC<{ completedCount: number }> = React.memo(
  ({ completedCount }) => {
    const seg1Lit = completedCount >= 1;
    const seg2Lit = completedCount >= 2;
    const seg3Lit = completedCount >= 3;

    return (
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 900 130"
        preserveAspectRatio="none"
      >
        {/* Warm earthen trail shadow */}
        <Path
          d="M 110 80 Q 250 26 390 72 T 670 66 Q 755 54 830 68"
          fill="none"
          stroke="#9E7138"
          strokeWidth="30"
          strokeLinecap="round"
          opacity="0.28"
        />
        {/* Sunlit sandy meadow path */}
        <Path
          d="M 110 76 Q 250 22 390 68 T 670 62 Q 755 50 830 64"
          fill="none"
          stroke="#EBD09B"
          strokeWidth="24"
          strokeLinecap="round"
        />
        {/* Golden stitched storybook trail line */}
        <Path
          d="M 110 76 Q 250 22 390 68 T 670 62 Q 755 50 830 64"
          fill="none"
          stroke="#C28B3E"
          strokeWidth="3.5"
          strokeDasharray="10 12"
          strokeLinecap="round"
          opacity="0.82"
        />
        {/* Cute meadow grass tufts & blossoms beside trail */}
        <Circle cx="242" cy="24" r="4.5" fill="#F9D55C" />
        <Circle cx="298" cy="28" r="3.8" fill="#89C9E8" />
        <Circle cx="512" cy="108" r="4.5" fill="#F6A2B8" />
        <Circle cx="566" cy="102" r="4" fill="#F9D55C" />
        <Circle cx="766" cy="34" r="4" fill="#F9D55C" />

        {/* Stepping stones between Stop 1 -> Stop 2 */}
        <Ellipse cx="215" cy="51" rx="11" ry="8.5" fill={seg1Lit ? '#FFD952' : '#FFF7E2'} stroke="#6F4922" strokeWidth="2.6" />
        <Ellipse cx="265" cy="46" rx="12.5" ry="9.5" fill={seg1Lit ? '#FFD952' : '#FFF7E2'} stroke="#6F4922" strokeWidth="2.6" />
        <Ellipse cx="315" cy="54" rx="11" ry="8.5" fill={seg1Lit ? '#FFD952' : '#FFF7E2'} stroke="#6F4922" strokeWidth="2.6" />

        {/* Stepping stones between Stop 2 -> Stop 3 */}
        <Ellipse cx="485" cy="81" rx="11" ry="8.5" fill={seg2Lit ? '#FFD952' : '#FFF7E2'} stroke="#6F4922" strokeWidth="2.6" />
        <Ellipse cx="535" cy="84" rx="12.5" ry="9.5" fill={seg2Lit ? '#FFD952' : '#FFF7E2'} stroke="#6F4922" strokeWidth="2.6" />
        <Ellipse cx="585" cy="76" rx="11" ry="8.5" fill={seg2Lit ? '#FFD952' : '#FFF7E2'} stroke="#6F4922" strokeWidth="2.6" />

        {/* Stepping stones between Stop 3 -> Treasure Chest */}
        <Ellipse cx="745" cy="57" rx="10" ry="8" fill={seg3Lit ? '#FFD952' : '#FFF7E2'} stroke="#6F4922" strokeWidth="2.6" />
        <Ellipse cx="786" cy="59" rx="11" ry="8.5" fill={seg3Lit ? '#FFD952' : '#FFF7E2'} stroke="#6F4922" strokeWidth="2.6" />
      </Svg>
    );
  }
);

/**
 * Play with Whit! Guided 3-Stop Storybook Adventure Trail & Grand Finale.
 * - Eliminates 20-card choice overload for toddlers with a single joyful 3-stop journey.
 * - Animates Whit physically trotting between stepping stones as each stop is completed.
 * - Rewards completing all 3 stops with +2 Bonus Stars, a guaranteed new Zoo Sticker,
 *   and one-tap access to a fresh adventure or bonus creative sandbox treat!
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
    shuffleAdventure,
    launchCurrentAdventureStop,
    startNewAdventureFromFinale,
    openAdventureBonusTreat,
    closeAdventureTrail,
  } = useApp();
  const { isTablet, isTabletLandscape, width } = useResponsive();

  const isWideTrail = width >= 680;
  const isFinished = Boolean(
    activeAdventure && activeAdventure.currentIndex >= activeAdventure.stops.length
  );

  // Whit walking progress along the 3 horizontal stops (0 -> Stop 1, 1 -> Stop 2, 2 -> Stop 3)
  const whitStopAnim = useRef(new Animated.Value(0)).current;
  const ctaPulse = useRef(new Animated.Value(1)).current;
  const activeCardBob = useRef(new Animated.Value(0)).current;
  const sunSpin = useRef(new Animated.Value(0)).current;

  const [isWalking, setIsWalking] = useState(false);
  const [burstTick, setBurstTick] = useState<number | null>(null);
  const [laneWidth, setLaneWidth] = useState<number>(
    Math.min(width - 96, 860)
  );

  const unlockedHatMeta = useMemo(() => {
    if (!latestUnlockedAccessory) return null;
    return WHIT_ACCESSORIES.find((a) => a.id === latestUnlockedAccessory) ?? null;
  }, [latestUnlockedAccessory]);

  const wearingUnlockedHat =
    Boolean(unlockedHatMeta) && whitAccessory === unlockedHatMeta?.id;

  // Animate Whit trotting from the completed stop to the next stepping stone + speak bundled Laura prompt
  useEffect(() => {
    if (!activeAdventure) return;

    const targetIdx = Math.min(
      activeAdventure.currentIndex,
      activeAdventure.stops.length - 1
    );
    const fromIdx = activeAdventure.walkFromIndex;

    let walkDoneTimer: ReturnType<typeof setTimeout> | null = null;
    let voiceTimer: ReturnType<typeof setTimeout> | null = null;

    if (isFinished) {
      setIsWalking(false);
      setBurstTick(Date.now());
      voiceTimer = setTimeout(() => {
        if (latestUnlockedAccessory) {
          soundEngine.speakWord('New hat unlocked!', { queue: true, minGapSec: 0.14 });
        } else if (activeAdventure.bonusSticker) {
          soundEngine.speakWord('New friend found!', { queue: true, minGapSec: 0.14 });
        } else {
          soundEngine.speakWord('Amazing job! You earned a star!', {
            queue: true,
            minGapSec: 0.14,
          });
        }
      }, 360);
    } else if (fromIdx !== null && fromIdx !== targetIdx) {
      whitStopAnim.setValue(fromIdx);
      setIsWalking(true);
      Animated.timing(whitStopAnim, {
        toValue: targetIdx,
        duration: 920,
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: true,
      }).start(() => {
        setIsWalking(false);
        setBurstTick(Date.now());
      });
      voiceTimer = setTimeout(() => {
        soundEngine.speakWord(
          targetIdx === 1 ? 'Great job! Follow the star!' : "Amazing job! Let's play!",
          { queue: true, minGapSec: 0.12 }
        );
      }, 240);
    } else {
      whitStopAnim.setValue(targetIdx);
      setIsWalking(false);
      setBurstTick(Date.now());
      voiceTimer = setTimeout(() => {
        soundEngine.speakWord("Hi friend! Let's play!", {
          queue: true,
          minGapSec: 0.12,
        });
      }, 220);
    }

    return () => {
      if (walkDoneTimer) clearTimeout(walkDoneTimer);
      if (voiceTimer) clearTimeout(voiceTimer);
    };
  }, [
    activeAdventure?.id,
    activeAdventure?.currentIndex,
    activeAdventure?.walkFromIndex,
    activeAdventure?.bonusSticker,
    isFinished,
    latestUnlockedAccessory,
    whitStopAnim,
  ]);

  // Gentle inviting pulse on the primary CTA & active stop card + slow finale sunburst rotation
  useEffect(() => {
    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(ctaPulse, {
          toValue: 1.04,
          duration: 760,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(ctaPulse, {
          toValue: 1,
          duration: 760,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );

    const bobLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(activeCardBob, {
          toValue: -5,
          duration: 950,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(activeCardBob, {
          toValue: 0,
          duration: 950,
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
    bobLoop.start();
    spinLoop.start();
    return () => {
      pulseLoop.stop();
      bobLoop.stop();
      spinLoop.stop();
    };
  }, [activeCardBob, ctaPulse, sunSpin]);

  if (!activeAdventure) {
    return null;
  }

  const currentStop =
    !isFinished ? activeAdventure.stops[activeAdventure.currentIndex] : null;
  const currentMeta = currentStop
    ? GAMES.find((g) => g.id === currentStop.gameId) ?? null
    : null;
  const canShuffle =
    !isFinished && activeAdventure.completedStops.length === 0;

  const btnSize = isTablet ? 58 : 46;
  const whitLaneSize = isTabletLandscape ? 114 : isTablet ? 124 : 112;

  // Compute exact centers of the 3 stop medallions relative to whitLane's measured width
  const colW = Math.min(230, Math.max(120, (laneWidth - 92 - 42) / 3));
  const gapSpan = Math.max(14, (laneWidth - colW * 3 - 92) / 3);
  const stopX0 = colW * 0.5;
  const stopX1 = colW + gapSpan + colW * 0.5;
  const stopX2 = (colW + gapSpan) * 2 + colW * 0.5;

  const whitTranslateX = whitStopAnim.interpolate({
    inputRange: [0, 1, 2],
    outputRange: [
      stopX0 - whitLaneSize * 0.5,
      stopX1 - whitLaneSize * 0.5,
      stopX2 - whitLaneSize * 0.5,
    ],
  });

  const sunRotate = sunSpin.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const handleWearNewHat = () => {
    if (!unlockedHatMeta) return;
    soundEngine.unlock();
    setWhitAccessory(unlockedHatMeta.id);
    soundEngine.playGorillaGiggle();
    soundEngine.speakWord(unlockedHatMeta.label);
    setBurstTick(Date.now());
  };

  return (
    <View style={[styles.container, isTablet && styles.containerTablet]}>
      {/* Top Bar: Home | Trail Title + 3 Stars | Shuffle (on Stop 1) + Audio */}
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
            <HomeIcon size={isTablet ? 28 : 22} color="#FFF9EC" />
          </View>
        </TactileButton>

        <View style={[styles.titleBarPill, isTablet && styles.titleBarPillTablet]}>
          <View style={styles.titleBarSheen} pointerEvents="none" />
          {isTablet && <View style={styles.titleBarRivetL} pointerEvents="none" />}
          {isTablet && <View style={styles.titleBarRivetR} pointerEvents="none" />}
          {isTablet && <StoryIcon name="star" size={20} />}
          <Text
            style={[styles.titleBarText, isTablet && styles.titleBarTextTablet]}
            numberOfLines={1}
          >
            {isTablet ? activeAdventure.title : 'Whit’s Trail'}
          </Text>
          <View style={styles.headerStarsTrack}>
            {[0, 1, 2].map((idx) => (
              <StarIcon
                key={idx}
                size={isTablet ? 19 : 14}
                filled={activeAdventure.completedStops.includes(idx)}
              />
            ))}
          </View>
        </View>

        <View style={styles.topRightRow}>
          {canShuffle && (
            <TactileButton
              onPress={shuffleAdventure}
              accessibilityLabel="Shuffle new adventure games"
            >
              <View
                style={[
                  styles.shuffleBtn,
                  isTablet && styles.shuffleBtnTablet,
                ]}
              >
                <StoryIcon name="flip" size={isTablet ? 20 : 17} color={COLORS.woodDark} />
                {isTablet && <Text style={styles.shuffleBtnText}>New Trail</Text>}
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
                size={isTablet ? 26 : 21}
                color={COLORS.woodDark}
              />
            </View>
          </TactileButton>
        </View>
      </View>

      {/* Main Content: Either Active 3-Stop Storybook Trail OR Grand Adventure Finale */}
      {isFinished ? (
        <ScrollView
          style={{ flex: 1, width: '100%' }}
          contentContainerStyle={[
            styles.finaleScroll,
            isTablet && styles.finaleScrollTablet,
          ]}
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.woodFrameOuter, styles.finaleWoodOuter]}>
            <WoodFrameRivets />
            <View style={[styles.finaleBoard, isTablet && styles.finaleBoardTablet]}>
              <Image
                source={STORYBOOK_ASSETS.bgAdventureMap}
                style={styles.mapBgImage}
                resizeMode="cover"
              />
              <View style={styles.mapBgVeilFinale} pointerEvents="none" />

              <View style={styles.finaleHeaderBadge}>
                <StoryIcon name="medal" size={isTablet ? 24 : 19} />
                <Text
                  style={[
                    styles.finaleHeaderText,
                    isTablet && { fontSize: 22 },
                  ]}
                >
                  Adventure Complete!
                </Text>
                <StoryIcon name="sparkle" size={isTablet ? 22 : 18} />
              </View>

              {/* Whit Victory Celebration Centerpiece */}
              <View style={styles.finaleHeroRow}>
                <View style={styles.finaleWhitWrap}>
                  <Animated.View
                    pointerEvents="none"
                    style={[
                      styles.sunburstWrap,
                      {
                        width: isTablet ? 210 : 164,
                        height: isTablet ? 210 : 164,
                        transform: [{ rotate: sunRotate }],
                      },
                    ]}
                  >
                    <FinaleSunburstSvg size={isTablet ? 210 : 164} />
                  </Animated.View>
                  <WhitMascot
                    mood="cheer"
                    size={isTablet ? 168 : 134}
                    interactive
                    onPress={() => setBurstTick(Date.now())}
                  />
                  {burstTick && (
                    <View style={styles.burstOverlay} pointerEvents="none">
                      <SnapBurst key={burstTick} size={isTablet ? 170 : 134} />
                    </View>
                  )}
                </View>

                {/* Grand Treasure Rewards Stack */}
                <View style={styles.finaleRewardsCol}>
                  <View style={styles.bonusStarsPill}>
                    <StarIcon size={isTablet ? 26 : 22} filled />
                    <StarIcon size={isTablet ? 26 : 22} filled />
                    <Text
                      style={[
                        styles.bonusStarsText,
                        isTablet && { fontSize: 18 },
                      ]}
                    >
                      +2 Bonus Stars!
                    </Text>
                  </View>

                  {activeAdventure.bonusSticker && (
                    <View style={styles.bonusStickerCard}>
                      <ZooExhibitAnimalSvg
                        animal={activeAdventure.bonusSticker as ExhibitAnimalKind}
                        size={isTablet ? 52 : 42}
                      />
                      <View style={{ flex: 1 }}>
                        <View style={styles.eyebrowRow}>
                          <StoryIcon name="gift" size={14} />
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
                      <WhitAccessorySvg
                        accessory={unlockedHatMeta.id}
                        size={isTablet ? 44 : 36}
                      />
                      <View style={{ flex: 1 }}>
                        <View style={styles.eyebrowRow}>
                          <StoryIcon name="sparkle" size={14} />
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

                  {/* Completed 3-stop mini trophy medallions */}
                  <View style={styles.trophyStrip}>
                    {activeAdventure.stops.map((stop, idx) => {
                      const meta = GAMES.find((g) => g.id === stop.gameId);
                      return (
                        <View key={`${stop.gameId}-${idx}`} style={styles.trophyChip}>
                          <View style={styles.trophyThumbWrap}>
                            <Image
                              source={STORYBOOK_GAME_ICONS[stop.gameId]}
                              style={styles.fillImg}
                              resizeMode="cover"
                            />
                          </View>
                          <View style={styles.trophyCheckDot}>
                            <StoryIcon name="check" size={10} color="#FFFFFF" />
                          </View>
                          <Text style={styles.trophyLabel} numberOfLines={1}>
                            {meta?.title ?? ''}
                          </Text>
                        </View>
                      );
                    })}
                  </View>
                </View>
              </View>

              {/* Primary Finale Action: Fresh New Adventure */}
              <Animated.View
                style={[
                  styles.finaleCtaWrap,
                  { transform: [{ scale: ctaPulse }] },
                ]}
              >
                <TactileButton
                  onPress={startNewAdventureFromFinale}
                  accessibilityLabel="Start a new 3-stop adventure with Whit"
                  style={{ width: '100%' }}
                >
                  <View style={[styles.primaryCta, isTablet && styles.primaryCtaTablet]}>
                    <View style={styles.primaryCtaSheen} pointerEvents="none" />
                    <View style={[styles.ctaPlayMedallion, isTablet && styles.ctaPlayMedallionTablet]}>
                      <PlayNextIcon size={isTablet ? 22 : 18} color={COLORS.woodDark} />
                    </View>
                    <Text
                      style={[
                        styles.primaryCtaText,
                        isTablet && styles.primaryCtaTextTablet,
                      ]}
                    >
                      Start New Adventure!
                    </Text>
                  </View>
                </TactileButton>
              </Animated.View>

              {/* Bonus Creative Play Treats with watercolor preview windows */}
              <View style={styles.bonusTreatsSection}>
                <View style={styles.bonusTreatsHeadingPill}>
                  <StoryIcon name="sparkle" size={14} />
                  <Text style={styles.bonusTreatsHeading}>
                    Or Enjoy a Creative Bonus Treat:
                  </Text>
                </View>
                <View style={styles.bonusTreatsRow}>
                  {ADVENTURE_BONUS_TREATS.map((treat) => (
                    <TactileButton
                      key={treat.gameId}
                      onPress={() => openAdventureBonusTreat(treat.gameId)}
                      accessibilityLabel={`Play ${treat.label}`}
                      style={styles.bonusTreatCol}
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
                          {treat.label}
                        </Text>
                      </View>
                    </TactileButton>
                  ))}
                </View>
              </View>

              {adventuresCompletedToday > 0 && (
                <View style={styles.dailyCountChip}>
                  <StarIcon size={14} filled />
                  <Text style={styles.dailyCountNote}>
                    {adventuresCompletedToday === 1
                      ? '1 Zoo Adventure completed today!'
                      : `${adventuresCompletedToday} Zoo Adventures completed today!`}
                  </Text>
                </View>
              )}
            </View>
          </View>
        </ScrollView>
      ) : isWideTrail ? (
        /* TABLET HORIZONTAL STORYBOOK STEPPING-STONE MAP */
        <View style={styles.tabletStageOuter}>
          <View style={styles.woodFrameOuter}>
            <WoodFrameRivets />
            <View
              style={[styles.mapBoard, isTabletLandscape && styles.mapBoardLandscape]}
            >
              {/* Hand-painted watercolor jungle meadow map backdrop */}
              <Image
                source={STORYBOOK_ASSETS.bgAdventureMap}
                style={styles.mapBgImage}
                resizeMode="cover"
              />
              <View style={styles.mapBgVeil} pointerEvents="none" />

              {/* Friendly Storybook Parchment Ribbon Banner */}
              <View style={styles.promptBanner}>
                <View style={styles.promptBannerDot} />
                <StoryIcon name="sparkle" size={18} />
                <Text style={styles.promptBannerText}>
                  {activeAdventure.currentIndex === 0
                    ? 'Tap Stop 1 to start your 3-stop journey with Whit!'
                    : activeAdventure.currentIndex === 1
                    ? 'Awesome warm-up! Ready for Stop 2 with Whit?'
                    : 'Almost at the treasure! Ready for the Final Stop?'}
                </Text>
                <View style={styles.promptBannerDot} />
              </View>

              {/* Animated Whit Meadow Walking Lane aligned above the 3 stop medallions */}
              <View
                style={[styles.whitLane, { height: whitLaneSize + 6 }]}
                onLayout={(e) => {
                  const w = e.nativeEvent.layout.width;
                  if (w > 200) setLaneWidth(w);
                }}
              >
                <Animated.View
                  style={[
                    styles.whitWalker,
                    {
                      width: whitLaneSize,
                      height: whitLaneSize,
                      transform: [{ translateX: whitTranslateX }],
                    },
                  ]}
                >
                  <WhitMascot
                    mood={isWalking ? 'trot' : 'wave'}
                    size={whitLaneSize}
                    interactive
                    onPress={() => setBurstTick(Date.now())}
                  />
                  {burstTick && !isWalking && (
                    <View style={styles.burstOverlay} pointerEvents="none">
                      <SnapBurst key={burstTick} size={whitLaneSize} />
                    </View>
                  )}
                </Animated.View>
              </View>

              {/* Winding Stepping-Stone Path + 3 Illustrated Stop Medallions + Illustrated Treasure Chest Goal */}
              <View style={styles.tabletStopsZone}>
                <View style={styles.trailSvgOverlay} pointerEvents="none">
                  <TabletTrailPathSvg
                    completedCount={activeAdventure.completedStops.length}
                  />
                </View>

                <View style={styles.tabletStopsRow}>
                  {activeAdventure.stops.map((stop, idx) => {
                    const meta = GAMES.find((g) => g.id === stop.gameId);
                    if (!meta) return null;
                    const done = activeAdventure.completedStops.includes(idx);
                    const active = idx === activeAdventure.currentIndex;
                    const upcoming = !done && !active;

                    return (
                      <Animated.View
                        key={`${stop.gameId}-${idx}`}
                        style={[
                          styles.tabletStopCol,
                          active && {
                            transform: [{ translateY: activeCardBob }],
                            zIndex: 10,
                          },
                        ]}
                      >
                        <TactileButton
                          onPress={active ? launchCurrentAdventureStop : undefined}
                          disabled={!active}
                          accessibilityLabel={
                            active
                              ? `Play Stop ${idx + 1}: ${meta.title}`
                              : done
                              ? `Completed Stop ${idx + 1}: ${meta.title}`
                              : `Upcoming Stop ${idx + 1}: ${meta.title}`
                          }
                          style={{ width: '100%' }}
                        >
                          <View
                            style={[
                              styles.stopCard,
                              {
                                backgroundColor: meta.plaqueBg,
                                borderColor: active
                                  ? '#D99114'
                                  : done
                                  ? '#2E7D3B'
                                  : meta.plaqueBorder,
                              },
                              active && styles.stopCardActive,
                              done && styles.stopCardDone,
                              upcoming && styles.stopCardUpcoming,
                            ]}
                          >
                            {/* Top-left numbered / completed medallion badge */}
                            <View
                              style={[
                                styles.stopNumBadge,
                                done && styles.stopNumBadgeDone,
                                active && styles.stopNumBadgeActive,
                              ]}
                            >
                              {done ? (
                                <StoryIcon name="check" size={16} color="#FFFFFF" />
                              ) : (
                                <Text
                                  style={[
                                    styles.stopNumText,
                                    active && { color: COLORS.woodDark },
                                  ]}
                                >
                                  {idx + 1}
                                </Text>
                              )}
                            </View>

                            {/* Free Try badge if Starter Pack sample stop */}
                            {stop.isFreeSample && !done && (
                              <View style={styles.samplePill}>
                                <StoryIcon name="gift" size={11} />
                                <Text style={styles.samplePillText}>Free Try</Text>
                              </View>
                            )}

                            {/* Watercolor Game Exhibit Preview with glossy top sheen */}
                            <View
                              style={[
                                styles.stopThumbWrap,
                                isTabletLandscape && { height: 106 },
                              ]}
                            >
                              <Image
                                source={STORYBOOK_GAME_ICONS[stop.gameId]}
                                style={styles.fillImg}
                                resizeMode="cover"
                              />
                              <View style={styles.thumbSheen} pointerEvents="none" />
                              {done && (
                                <View style={styles.doneTint}>
                                  <StarIcon size={36} filled />
                                </View>
                              )}
                            </View>

                            <View
                              style={[
                                styles.stopRolePill,
                                active && styles.stopRolePillActive,
                                done && styles.stopRolePillDone,
                              ]}
                            >
                              <Text
                                style={[
                                  styles.stopRoleTag,
                                  active && styles.stopRoleTagActive,
                                  done && styles.stopRoleTagDone,
                                ]}
                                numberOfLines={1}
                              >
                                {active
                                  ? 'UP NEXT!'
                                  : done
                                  ? 'COMPLETE!'
                                  : stop.roleLabel}
                              </Text>
                            </View>
                            <Text style={styles.stopTitle} numberOfLines={1}>
                              {meta.title}
                            </Text>
                          </View>
                        </TactileButton>
                      </Animated.View>
                    );
                  })}

                  {/* End-of-Trail Illustrated Golden Treasure Chest Goal */}
                  <View style={styles.treasureGoalCol}>
                    <View style={styles.treasureHalo} pointerEvents="none" />
                    <View style={styles.treasureGoalMedallion}>
                      <Image
                        source={STORYBOOK_ASSETS.iconToybox}
                        style={styles.fillImg}
                        resizeMode="cover"
                      />
                    </View>
                    <View style={styles.treasureLabelRibbon}>
                      <Text style={styles.treasureGoalLabel}>+2 Stars</Text>
                      <Text style={styles.treasureGoalSub}>& Friend!</Text>
                    </View>
                  </View>
                </View>
              </View>

              {/* Giant Sculpted Emerald-and-Gold Launch Plaque */}
              {currentMeta && (
                <Animated.View
                  style={[
                    styles.launchCtaWrap,
                    { transform: [{ scale: ctaPulse }] },
                  ]}
                >
                  <TactileButton
                    onPress={launchCurrentAdventureStop}
                    accessibilityLabel={`Play ${currentMeta.title}`}
                    style={{ width: '100%' }}
                  >
                    <View style={[styles.primaryCta, styles.primaryCtaTablet]}>
                      <View style={styles.primaryCtaSheen} pointerEvents="none" />
                      <View style={[styles.ctaPlayMedallion, styles.ctaPlayMedallionTablet]}>
                        <PlayNextIcon size={22} color={COLORS.woodDark} />
                      </View>
                      <Text style={[styles.primaryCtaText, styles.primaryCtaTextTablet]}>
                        {activeAdventure.currentIndex === 0
                          ? `Let's Play: ${currentMeta.title}!`
                          : activeAdventure.currentIndex === 1
                          ? `Next Stop: ${currentMeta.title}!`
                          : `Final Stop: ${currentMeta.title}!`}
                      </Text>
                    </View>
                  </TactileButton>
                </Animated.View>
              )}
            </View>
          </View>
        </View>
      ) : (
        /* PHONE VERTICAL STEPPING-STONE TRAIL */
        <ScrollView
          style={{ flex: 1, width: '100%' }}
          contentContainerStyle={styles.phoneScroll}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.phoneWoodFrameOuter}>
            <WoodFrameRivets />
            <View style={styles.phoneBoard}>
              <Image
                source={STORYBOOK_ASSETS.bgAdventureMap}
                style={styles.mapBgImage}
                resizeMode="cover"
              />
              <View style={styles.mapBgVeilPhone} pointerEvents="none" />

              {/* Friendly Whit Header + Storybook Speech Ribbon */}
              <View style={styles.phoneWhitRow}>
                <View style={{ width: 92, height: 92, alignItems: 'center', justifyContent: 'center' }}>
                  <WhitMascot
                    mood={isWalking ? 'trot' : 'wave'}
                    size={92}
                    interactive
                    onPress={() => setBurstTick(Date.now())}
                  />
                </View>
                <View style={styles.phoneSpeechPill}>
                  <Text style={styles.phoneSpeechEyebrow} numberOfLines={1}>
                    {activeAdventure.title.toUpperCase()} • STOP {activeAdventure.currentIndex + 1}/3
                  </Text>
                  <Text style={styles.phoneSpeechText}>
                    {currentMeta
                      ? activeAdventure.currentIndex === 0
                        ? `Let's start with ${currentMeta.title}!`
                        : activeAdventure.currentIndex === 1
                        ? `Great job! Next up is ${currentMeta.title}!`
                        : `Last stop: ${currentMeta.title} for your treasure!`
                      : "Let's play!"}
                  </Text>
                </View>
              </View>

              {/* 3 Vertical Illustrated Trail Stops */}
              <View style={styles.phoneStopsStack}>
                {activeAdventure.stops.map((stop, idx) => {
                  const meta = GAMES.find((g) => g.id === stop.gameId);
                  if (!meta) return null;
                  const done = activeAdventure.completedStops.includes(idx);
                  const active = idx === activeAdventure.currentIndex;

                  return (
                    <React.Fragment key={`${stop.gameId}-${idx}`}>
                      <TactileButton
                        onPress={active ? launchCurrentAdventureStop : undefined}
                        disabled={!active}
                        accessibilityLabel={
                          active
                            ? `Play Stop ${idx + 1}: ${meta.title}`
                            : `Stop ${idx + 1}: ${meta.title}`
                        }
                        style={{ width: '100%' }}
                      >
                        <View
                          style={[
                            styles.phoneStopCard,
                            {
                              backgroundColor: meta.plaqueBg,
                              borderColor: active
                                ? '#D99114'
                                : done
                                ? '#2E7D3B'
                                : meta.plaqueBorder,
                            },
                            active && styles.phoneStopCardActive,
                            !done && !active && { opacity: 0.78 },
                          ]}
                        >
                          <View style={styles.phoneStopThumb}>
                            <Image
                              source={STORYBOOK_GAME_ICONS[stop.gameId]}
                              style={styles.fillImg}
                              resizeMode="cover"
                            />
                            <View style={styles.thumbSheen} pointerEvents="none" />
                          </View>
                          <View style={{ flex: 1 }}>
                            <View style={styles.eyebrowRow}>
                              <Text
                                style={[styles.phoneStopRole, { flexShrink: 1 }]}
                                numberOfLines={1}
                              >
                                {done
                                  ? 'COMPLETE!'
                                  : active
                                  ? `STOP ${idx + 1} • UP NEXT`
                                  : `STOP ${idx + 1} • ${stop.role === 'warmup' ? 'PUZZLE' : stop.role === 'discover' ? 'DISCOVER' : 'FINALE'}`}
                              </Text>
                              {stop.isFreeSample && !done && (
                                <View style={styles.phoneSampleTag}>
                                  <Text style={styles.phoneSampleTagText}>Free Try</Text>
                                </View>
                              )}
                            </View>
                            <Text style={styles.phoneStopTitle} numberOfLines={1}>
                              {meta.title}
                            </Text>
                          </View>
                          <View
                            style={[
                              styles.phoneStatusCircle,
                              done && styles.phoneStatusDone,
                              active && styles.phoneStatusActive,
                            ]}
                          >
                            {done ? (
                              <StoryIcon name="check" size={18} color="#FFFFFF" />
                            ) : active ? (
                              <PlayNextIcon size={18} color={COLORS.woodDark} />
                            ) : (
                              <Text style={styles.phoneStatusNum}>{idx + 1}</Text>
                            )}
                          </View>
                        </View>
                      </TactileButton>

                      {idx < 2 && (
                        <View style={styles.phoneConnector}>
                          <View
                            style={[
                              styles.connectorDot,
                              done && styles.connectorDotLit,
                            ]}
                          />
                          <View
                            style={[
                              styles.connectorDot,
                              done && styles.connectorDotLit,
                            ]}
                          />
                        </View>
                      )}
                    </React.Fragment>
                  );
                })}

                {/* Illustrated Treasure Chest finish hint */}
                <View style={styles.phoneTreasureRow}>
                  <View style={styles.phoneTreasureThumb}>
                    <Image
                      source={STORYBOOK_ASSETS.iconToybox}
                      style={styles.fillImg}
                      resizeMode="cover"
                    />
                  </View>
                  <Text style={styles.phoneTreasureText}>
                    Finish all 3 stops for +2 Bonus Stars & a New Zoo Friend!
                  </Text>
                </View>
              </View>

              {/* Primary Phone CTA */}
              {currentMeta && (
                <Animated.View
                  style={[
                    styles.phoneCtaWrap,
                    { transform: [{ scale: ctaPulse }] },
                  ]}
                >
                  <TactileButton
                    onPress={launchCurrentAdventureStop}
                    accessibilityLabel={`Play ${currentMeta.title}`}
                    style={{ width: '100%' }}
                  >
                    <View style={styles.primaryCta}>
                      <View style={styles.primaryCtaSheen} pointerEvents="none" />
                      <View style={styles.ctaPlayMedallion}>
                        <PlayNextIcon size={18} color={COLORS.woodDark} />
                      </View>
                      <Text style={styles.primaryCtaText} numberOfLines={1}>
                        Play {currentMeta.title}!
                      </Text>
                    </View>
                  </TactileButton>
                </Animated.View>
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
    paddingBottom: 12,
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
    paddingTop: 14,
    paddingBottom: 8,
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
    height: 58,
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
  /* Carved Honey-Oak Wooden Map Frame */
  woodFrameOuter: {
    width: '100%',
    maxWidth: 978,
    backgroundColor: '#B87A3E',
    borderRadius: 40,
    borderWidth: 4,
    borderColor: '#543217',
    borderBottomWidth: 11,
    padding: 9,
    position: 'relative',
    shadowColor: '#2B1B0E',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.28,
    shadowRadius: 18,
    elevation: 12,
  },
  phoneWoodFrameOuter: {
    width: '100%',
    backgroundColor: '#B87A3E',
    borderRadius: 34,
    borderWidth: 3.5,
    borderColor: '#543217',
    borderBottomWidth: 9,
    padding: 7,
    position: 'relative',
    shadowColor: '#2B1B0E',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.24,
    shadowRadius: 12,
    elevation: 9,
  },
  finaleWoodOuter: {
    maxWidth: 800,
  },
  woodRivet: {
    position: 'absolute',
    width: 11,
    height: 11,
    borderRadius: 5.5,
    backgroundColor: '#FFE084',
    borderWidth: 2,
    borderColor: '#5E3817',
    zIndex: 40,
  },
  woodRivetTL: { top: 8, left: 10 },
  woodRivetTR: { top: 8, right: 10 },
  woodRivetBL: { bottom: 8, left: 10 },
  woodRivetBR: { bottom: 8, right: 10 },
  mapBgImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
  },
  mapBgVeil: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255, 250, 236, 0.14)',
  },
  mapBgVeilPhone: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255, 250, 236, 0.3)',
  },
  mapBgVeilFinale: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255, 250, 236, 0.24)',
  },
  /* Tablet Horizontal Storybook Map */
  tabletStageOuter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 22,
    paddingBottom: 14,
  },
  mapBoard: {
    width: '100%',
    backgroundColor: '#FDF6E2',
    borderRadius: 30,
    borderWidth: 2.5,
    borderColor: '#7A4D23',
    paddingHorizontal: 24,
    paddingVertical: 18,
    alignItems: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  mapBoardLandscape: {
    paddingVertical: 13,
    paddingHorizontal: 22,
  },
  promptBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255, 245, 206, 0.96)',
    borderRadius: 999,
    borderWidth: 2.5,
    borderColor: '#C48A2D',
    borderBottomWidth: 4.5,
    paddingHorizontal: 16,
    paddingVertical: 7,
    marginBottom: 4,
    zIndex: 10,
    shadowColor: '#543318',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.14,
    shadowRadius: 5,
    elevation: 3,
  },
  promptBannerDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#D69A32',
  },
  promptBannerText: {
    fontSize: 15,
    fontWeight: '900',
    color: COLORS.woodDark,
  },
  whitLane: {
    width: '100%',
    position: 'relative',
    justifyContent: 'flex-end',
    marginBottom: -2,
    zIndex: 20,
  },
  whitWalker: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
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
  tabletStopsZone: {
    width: '100%',
    position: 'relative',
    paddingVertical: 8,
    zIndex: 10,
  },
  trailSvgOverlay: {
    position: 'absolute',
    top: 22,
    left: 0,
    right: 0,
    height: 130,
    zIndex: 0,
  },
  tabletStopsRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 14,
    zIndex: 2,
  },
  tabletStopCol: {
    flex: 1,
    maxWidth: 230,
  },
  stopCard: {
    width: '100%',
    borderRadius: 26,
    borderWidth: 3.5,
    borderBottomWidth: 8,
    padding: 8,
    paddingBottom: 10,
    alignItems: 'center',
    position: 'relative',
    shadowColor: '#2B1F14',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.24,
    shadowRadius: 10,
    elevation: 6,
  },
  stopCardActive: {
    borderWidth: 4.5,
    borderBottomWidth: 10,
    shadowColor: '#C47D0E',
    shadowOpacity: 0.4,
    shadowRadius: 14,
  },
  stopCardDone: {
    opacity: 0.96,
  },
  stopCardUpcoming: {
    opacity: 0.84,
  },
  stopNumBadge: {
    position: 'absolute',
    top: -10,
    left: -8,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.woodPale,
    borderWidth: 3,
    borderColor: COLORS.woodDark,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 12,
    shadowColor: '#3A210D',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 4,
  },
  stopNumBadgeActive: {
    backgroundColor: '#FFE066',
    borderColor: COLORS.woodDark,
  },
  stopNumBadgeDone: {
    backgroundColor: '#3E9D4C',
    borderColor: '#1E5B2A',
  },
  stopNumText: {
    fontSize: 15,
    fontWeight: '900',
    color: COLORS.woodDark,
  },
  samplePill: {
    position: 'absolute',
    top: -9,
    right: -6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#FFE47A',
    borderWidth: 2.2,
    borderColor: COLORS.woodDark,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
    zIndex: 12,
  },
  samplePillText: {
    fontSize: 10.5,
    fontWeight: '900',
    color: COLORS.woodDark,
  },
  stopThumbWrap: {
    width: '100%',
    height: 118,
    borderRadius: 18,
    borderWidth: 2.5,
    borderColor: 'rgba(74, 53, 37, 0.28)',
    overflow: 'hidden',
    marginBottom: 7,
    backgroundColor: '#FFF9EC',
    position: 'relative',
  },
  thumbSheen: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 15,
    backgroundColor: 'rgba(255, 253, 240, 0.18)',
  },
  fillImg: {
    width: '100%',
    height: '100%',
  },
  doneTint: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(255, 250, 224, 0.38)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stopRolePill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    marginBottom: 3,
    backgroundColor: 'rgba(93, 58, 26, 0.1)',
  },
  stopRolePillActive: {
    backgroundColor: '#FFE066',
    borderWidth: 1.5,
    borderColor: '#A66C10',
  },
  stopRolePillDone: {
    backgroundColor: '#D6F5DA',
    borderWidth: 1.5,
    borderColor: '#3E8C49',
  },
  stopRoleTag: {
    fontSize: 10,
    fontWeight: '900',
    color: '#7A4C1E',
    letterSpacing: 0.45,
  },
  stopRoleTagActive: {
    color: COLORS.woodDark,
  },
  stopRoleTagDone: {
    color: '#1E5E2A',
  },
  stopTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: COLORS.ink,
    textAlign: 'center',
  },
  treasureGoalCol: {
    width: 96,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  treasureHalo: {
    position: 'absolute',
    top: -4,
    width: 92,
    height: 92,
    borderRadius: 46,
    backgroundColor: 'rgba(255, 226, 102, 0.42)',
  },
  treasureGoalMedallion: {
    width: 80,
    height: 80,
    borderRadius: 24,
    backgroundColor: '#FFF3C4',
    borderWidth: 3.5,
    borderColor: '#B87314',
    borderBottomWidth: 7,
    overflow: 'hidden',
    marginBottom: 6,
    shadowColor: '#8A520A',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 7,
  },
  treasureLabelRibbon: {
    backgroundColor: 'rgba(255, 247, 214, 0.96)',
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#C98A28',
    paddingHorizontal: 8,
    paddingVertical: 3,
    alignItems: 'center',
  },
  treasureGoalLabel: {
    fontSize: 12.5,
    fontWeight: '900',
    color: COLORS.woodDark,
    lineHeight: 15,
  },
  treasureGoalSub: {
    fontSize: 11,
    fontWeight: '800',
    color: '#8C5B1A',
    lineHeight: 14,
  },
  launchCtaWrap: {
    width: '100%',
    maxWidth: 468,
    marginTop: 12,
    zIndex: 12,
  },
  primaryCta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 11,
    backgroundColor: '#3A9A4E',
    borderRadius: 999,
    borderWidth: 4,
    borderColor: '#1B5226',
    borderBottomWidth: 9,
    paddingVertical: 11,
    paddingHorizontal: 20,
    position: 'relative',
    shadowColor: '#184721',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.32,
    shadowRadius: 10,
    elevation: 9,
  },
  primaryCtaTablet: {
    paddingVertical: 12,
    paddingHorizontal: 26,
  },
  primaryCtaSheen: {
    position: 'absolute',
    top: 3,
    left: 22,
    right: 22,
    height: 12,
    borderRadius: 999,
    backgroundColor: 'rgba(235, 255, 224, 0.28)',
  },
  ctaPlayMedallion: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#FFE26A',
    borderWidth: 2.5,
    borderColor: COLORS.woodDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaPlayMedallionTablet: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  primaryCtaText: {
    fontSize: 17.5,
    fontWeight: '900',
    color: '#FFFDF5',
    letterSpacing: 0.3,
    textShadowColor: 'rgba(18, 58, 25, 0.4)',
    textShadowOffset: { width: 0, height: 1.5 },
    textShadowRadius: 1.5,
    flexShrink: 1,
  },
  primaryCtaTextTablet: {
    fontSize: 21,
  },
  /* Phone Vertical Trail */
  phoneScroll: {
    paddingHorizontal: 12,
    paddingTop: 4,
    paddingBottom: 28,
  },
  phoneBoard: {
    backgroundColor: '#FDF6E2',
    borderRadius: 26,
    borderWidth: 2.5,
    borderColor: '#7A4D23',
    padding: 13,
    gap: 11,
    position: 'relative',
    overflow: 'hidden',
  },
  phoneWhitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    zIndex: 5,
  },
  phoneSpeechPill: {
    flex: 1,
    backgroundColor: 'rgba(255, 245, 206, 0.96)',
    borderRadius: 20,
    borderWidth: 2.5,
    borderColor: '#C98A28',
    borderBottomWidth: 4.5,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  phoneSpeechEyebrow: {
    fontSize: 10.5,
    fontWeight: '900',
    color: '#9C6214',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  phoneSpeechText: {
    fontSize: 14.5,
    fontWeight: '900',
    color: COLORS.woodDark,
    lineHeight: 19,
  },
  phoneStopsStack: {
    alignItems: 'center',
    zIndex: 5,
  },
  phoneStopCard: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 22,
    borderWidth: 3,
    borderBottomWidth: 7,
    padding: 8,
    shadowColor: '#2B1F14',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 6,
    elevation: 4,
  },
  phoneStopCardActive: {
    borderWidth: 3.5,
    borderBottomWidth: 8,
    shadowColor: '#C47D0E',
    shadowOpacity: 0.3,
  },
  phoneStopThumb: {
    width: 68,
    height: 62,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: 'rgba(74, 53, 37, 0.24)',
    overflow: 'hidden',
    backgroundColor: '#FFF9EC',
    position: 'relative',
  },
  eyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 2,
  },
  phoneStopRole: {
    fontSize: 10.5,
    fontWeight: '900',
    color: '#855320',
    letterSpacing: 0.4,
  },
  phoneSampleTag: {
    backgroundColor: '#FFE47A',
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: COLORS.woodDark,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  phoneSampleTagText: {
    fontSize: 9.5,
    fontWeight: '900',
    color: COLORS.woodDark,
  },
  phoneStopTitle: {
    fontSize: 16.5,
    fontWeight: '900',
    color: COLORS.ink,
  },
  phoneStatusCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.woodPale,
    borderWidth: 2.5,
    borderColor: COLORS.woodDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  phoneStatusActive: {
    backgroundColor: '#FFE26A',
    borderColor: COLORS.woodDark,
  },
  phoneStatusDone: {
    backgroundColor: '#3E9D4C',
    borderColor: '#1E5B2A',
  },
  phoneStatusNum: {
    fontSize: 15,
    fontWeight: '900',
    color: COLORS.woodDark,
  },
  phoneConnector: {
    height: 18,
    alignItems: 'center',
    justifyContent: 'space-evenly',
  },
  connectorDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#D4B47B',
    borderWidth: 1.2,
    borderColor: '#8B622D',
  },
  connectorDotLit: {
    backgroundColor: '#FFD952',
    borderColor: '#8A560F',
  },
  phoneTreasureRow: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(255, 245, 206, 0.96)',
    borderRadius: 18,
    borderWidth: 2.5,
    borderColor: '#C98A28',
    borderBottomWidth: 4.5,
    paddingHorizontal: 10,
    paddingVertical: 8,
    width: '100%',
  },
  phoneTreasureThumb: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#A96B2C',
    overflow: 'hidden',
    backgroundColor: '#FFF9EC',
  },
  phoneTreasureText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '800',
    color: COLORS.woodDark,
  },
  phoneCtaWrap: {
    marginTop: 4,
    width: '100%',
    zIndex: 5,
  },
  /* Grand Adventure Finale */
  finaleScroll: {
    paddingHorizontal: 14,
    paddingTop: 4,
    paddingBottom: 28,
    alignItems: 'center',
  },
  finaleScrollTablet: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 26,
  },
  finaleBoard: {
    width: '100%',
    backgroundColor: '#FDF6E2',
    borderRadius: 28,
    borderWidth: 2.5,
    borderColor: '#7A4D23',
    padding: 16,
    alignItems: 'center',
    gap: 13,
    position: 'relative',
    overflow: 'hidden',
  },
  finaleBoardTablet: {
    paddingHorizontal: 26,
    paddingVertical: 20,
    gap: 15,
  },
  finaleHeaderBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFE47A',
    borderRadius: 999,
    borderWidth: 3,
    borderColor: COLORS.woodDark,
    borderBottomWidth: 6,
    paddingHorizontal: 20,
    paddingVertical: 8,
    zIndex: 5,
  },
  finaleHeaderText: {
    fontSize: 18,
    fontWeight: '900',
    color: COLORS.woodDark,
  },
  finaleHeroRow: {
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 18,
    zIndex: 5,
  },
  finaleWhitWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sunburstWrap: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  finaleRewardsCol: {
    flex: 1,
    minWidth: 250,
    maxWidth: 420,
    gap: 10,
    alignItems: 'stretch',
  },
  bonusStarsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: 'rgba(255, 243, 196, 0.96)',
    borderRadius: 20,
    borderWidth: 2.5,
    borderColor: '#D99114',
    borderBottomWidth: 5,
    paddingHorizontal: 14,
    paddingVertical: 9,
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
    backgroundColor: 'rgba(235, 248, 229, 0.96)',
    borderRadius: 20,
    borderWidth: 2.5,
    borderColor: '#5EA85C',
    borderBottomWidth: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  bonusHatCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(255, 242, 220, 0.96)',
    borderRadius: 20,
    borderWidth: 2.5,
    borderColor: '#D4943A',
    borderBottomWidth: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  stickerEyebrow: {
    fontSize: 10.5,
    fontWeight: '900',
    color: '#2B6E36',
    letterSpacing: 0.4,
  },
  hatEyebrow: {
    fontSize: 10.5,
    fontWeight: '900',
    color: '#A15B12',
    letterSpacing: 0.4,
  },
  rewardTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: COLORS.woodDark,
  },
  wearBtn: {
    backgroundColor: '#FFE066',
    borderWidth: 2.5,
    borderColor: COLORS.woodDark,
    borderBottomWidth: 4,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  wearBtnOn: {
    backgroundColor: '#C5F0C8',
    borderColor: '#256B34',
  },
  wearBtnText: {
    fontSize: 12.5,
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
    backgroundColor: 'rgba(255, 247, 224, 0.96)',
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#D4A863',
    borderBottomWidth: 4,
    padding: 6,
    position: 'relative',
  },
  trophyThumbWrap: {
    width: '100%',
    height: 46,
    borderRadius: 10,
    overflow: 'hidden',
    marginBottom: 4,
  },
  trophyCheckDot: {
    position: 'absolute',
    top: 3,
    right: 3,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#3E9D4C',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  trophyLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    color: COLORS.woodDark,
  },
  finaleCtaWrap: {
    width: '100%',
    maxWidth: 430,
    zIndex: 5,
  },
  bonusTreatsSection: {
    width: '100%',
    alignItems: 'center',
    gap: 8,
    zIndex: 5,
  },
  bonusTreatsHeadingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255, 248, 224, 0.9)',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  bonusTreatsHeading: {
    fontSize: 12.5,
    fontWeight: '900',
    color: COLORS.woodDark,
  },
  bonusTreatsRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  bonusTreatCol: {
    flex: 1,
    maxWidth: 220,
  },
  bonusTreatCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    borderRadius: 18,
    borderWidth: 2.5,
    borderBottomWidth: 5,
    paddingVertical: 6,
    paddingHorizontal: 7,
  },
  bonusTreatThumb: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: 'rgba(74, 53, 37, 0.25)',
    overflow: 'hidden',
    backgroundColor: '#FFF9EC',
  },
  bonusTreatTitle: {
    fontSize: 12.5,
    fontWeight: '900',
    color: COLORS.woodDark,
    flexShrink: 1,
  },
  dailyCountChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255, 245, 206, 0.94)',
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: '#D9A84E',
    paddingHorizontal: 12,
    paddingVertical: 4,
    zIndex: 5,
  },
  dailyCountNote: {
    fontSize: 12,
    fontWeight: '800',
    color: '#7A4B14',
  },
});
