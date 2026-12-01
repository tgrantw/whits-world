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
import Svg, { Circle, Ellipse, Path } from 'react-native-svg';
import { STORYBOOK_ASSETS, STORYBOOK_GAME_ICONS } from '../assets/assetMap';
import { WhitMascot } from '../components/WhitMascot';
import { StoryIcon } from '../components/StorybookIcons';
import {
  CrownIcon,
  FullscreenIcon,
  LockIcon,
  SoundIcon,
  StarIcon,
  WoodenSignpostSvg,
} from '../components/JungleArt';
import { TactileButton } from '../components/TactileButton';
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
  screenWidth: number;
  reverse?: boolean;
}> = ({ top, color, accent, duration, delay, screenWidth, reverse = false }) => {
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

  const spanX = Math.max(360, Math.min(screenWidth, 1220)) + 48;
  const translateX = glide.interpolate({
    inputRange: [0, 1],
    outputRange: reverse ? [spanX, -48] : [-48, spanX],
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
const HomeAmbientLayer: React.FC<{ screenWidth: number }> = ({ screenWidth }) => {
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
        screenWidth={screenWidth}
      />
      <CanopyButterfly
        top={118}
        color="#F29CB8"
        accent="#FAD9E4"
        duration={13800}
        delay={4200}
        screenWidth={screenWidth}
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

const GameCardPreview: React.FC<{ id: GameId }> = React.memo(({ id }) => (
  <View style={styles.gameIconArtWrap}>
    <Image
      source={STORYBOOK_GAME_ICONS[id]}
      style={styles.gameIconArt}
      resizeMode="cover"
    />
    <View style={styles.gameIconSheen} pointerEvents="none" />
  </View>
));

export const HomeScreen: React.FC = () => {
  const {
    isUnlocked,
    isMuted,
    starsEarned,
    hasNewAccessory,
    bedtimeSecondsLeft,
    activeAdventure,
    adventuresCompletedToday,
    toggleMute,
    canPlayFreeSample,
    openGame,
    startOrResumeAdventure,
    openParentGate,
    openStarJar,
  } = useApp();
  const { isTablet, isTabletLandscape, width } = useResponsive();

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

  const mascotSize = isTabletLandscape ? 148 : isTablet ? 172 : 138;
  const signW = isTabletLandscape ? 264 : isTablet ? 304 : 264;
  const signH = isTabletLandscape ? 70 : isTablet ? 82 : 70;

  const hasPausedAdventure = Boolean(
    activeAdventure &&
      !activeAdventure.bonusClaimed &&
      activeAdventure.completedStops.length > 0 &&
      activeAdventure.currentIndex < activeAdventure.stops.length
  );

  const renderPlayWithWhitButton = () => {
    const thumbSize = isTablet && !isTabletLandscape ? 56 : 48;
    const isPortraitTablet = isTablet && !isTabletLandscape;

    return (
      <TactileButton
        onPress={startOrResumeAdventure}
        accessibilityLabel={
          hasPausedAdventure && activeAdventure
            ? `Continue Whit's Storybook, page ${activeAdventure.currentIndex + 1} of 3`
            : 'Play with Whit: 3-Page Interactive Picture Storybook'
        }
        style={[
          styles.adventureBtnWrap,
          isTabletLandscape && styles.adventureBtnWrapLandscape,
          isPortraitTablet && styles.heroPlaqueWrapTablet,
        ]}
      >
        <View
          style={[
            styles.adventurePlaque,
            isPortraitTablet && styles.adventurePlaqueTablet,
          ]}
        >
          {/* Warm sunlit top glaze highlight */}
          <View style={styles.adventurePlaqueSheen} pointerEvents="none" />

          {/* Framed watercolor magical open storybook window */}
          <View
            style={[
              styles.heroArtFrame,
              styles.adventureArtFrame,
              { width: thumbSize, height: thumbSize },
            ]}
          >
            <Image
              source={STORYBOOK_ASSETS.iconPlayWhit}
              style={styles.heroArtImg}
              resizeMode="cover"
            />
            <View style={styles.adventurePlayCorner}>
              <StoryIcon name="play" size={10} color={COLORS.woodDark} />
            </View>
          </View>

          <View style={{ flex: 1, minWidth: 0 }}>
            <Text
              style={[
                styles.adventureBtnTitle,
                isPortraitTablet && { fontSize: 18.5 },
              ]}
              numberOfLines={1}
            >
              {hasPausedAdventure ? 'Continue Story!' : 'Play with Whit!'}
            </Text>
            <Text
              style={[
                styles.adventureBtnSub,
                isPortraitTablet && { fontSize: 12.5 },
              ]}
              numberOfLines={1}
            >
              {hasPausedAdventure && activeAdventure
                ? `Page ${activeAdventure.currentIndex + 1} of ${activeAdventure.stops.length}`
                : adventuresCompletedToday > 0
                ? `${adventuresCompletedToday} Story Read Today`
                : '3-Page Picture Story'}
            </Text>
          </View>

          <View style={styles.adventureMiniStars}>
            {[0, 1, 2].map((idx) => (
              <StarIcon
                key={idx}
                size={isPortraitTablet ? 14 : 12}
                filled={
                  hasPausedAdventure && activeAdventure
                    ? activeAdventure.completedStops.includes(idx)
                    : idx === 0
                }
              />
            ))}
          </View>
        </View>
      </TactileButton>
    );
  };

  const renderToyboxButton = () => {
    const thumbSize = isTablet && !isTabletLandscape ? 56 : 48;
    const isPortraitTablet = isTablet && !isTabletLandscape;

    return (
      <TactileButton
        onPress={openStarJar}
        accessibilityLabel={`Open Whit's Toybox (${starsEarned} stars)`}
        style={[
          styles.toyboxBtnWrap,
          isTabletLandscape && styles.adventureBtnWrapLandscape,
          isPortraitTablet && styles.heroPlaqueWrapTablet,
        ]}
      >
        <View
          style={[
            styles.starPlaque,
            isPortraitTablet && styles.starPlaqueTablet,
            hasNewAccessory && styles.starPlaqueGiftGlow,
          ]}
        >
          {/* Warm cream sunlit bevel glaze */}
          <View style={styles.toyboxPlaqueSheen} pointerEvents="none" />

          {/* Framed watercolor open wooden treasure chest window */}
          <View
            style={[
              styles.heroArtFrame,
              styles.toyboxArtFrame,
              { width: thumbSize, height: thumbSize },
            ]}
          >
            <Image
              source={STORYBOOK_ASSETS.iconToybox}
              style={styles.heroArtImg}
              resizeMode="cover"
            />
          </View>

          <View style={{ flex: 1, minWidth: 0 }}>
            <Text
              style={[
                styles.toyboxBtnLabel,
                isPortraitTablet && { fontSize: 18 },
              ]}
              numberOfLines={1}
            >
              Whit’s Toybox
            </Text>
            <Text
              style={[
                styles.toyboxBtnSub,
                hasNewAccessory && styles.toyboxBtnSubNew,
                isPortraitTablet && { fontSize: 12.5 },
              ]}
              numberOfLines={1}
            >
              {hasNewAccessory ? 'New Hat Ready!' : 'Hats & Stickers'}
            </Text>
          </View>

          <View style={styles.toyboxStarChip}>
            <StarIcon size={isPortraitTablet ? 17 : 15} filled />
            <Text
              style={[
                styles.starCountText,
                isPortraitTablet && { fontSize: 16.5 },
              ]}
            >
              {starsEarned}
            </Text>
          </View>

          {hasNewAccessory && <View style={styles.newGiftDot} />}
        </View>
      </TactileButton>
    );
  };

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
                  { flexDirection: 'row', alignItems: 'center', gap: isTablet ? 5 : 3.5 },
                  active && {
                    backgroundColor: cat.activeBg,
                    borderColor: cat.activeBorder,
                    borderWidth: 2.5,
                  },
                ]}
              >
                <StoryIcon name={cat.icon} size={isTablet ? 17 : 13} />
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

              {/* Full-bleed hand-painted storybook exhibit window */}
              <View
                style={[
                  styles.plaqueInner,
                  isTabletLandscape
                    ? styles.plaqueInnerLandscape
                    : isTablet
                    ? styles.plaqueInnerTablet
                    : null,
                  { backgroundColor: game.plaqueInner },
                  locked && !hasFreeSample && { opacity: 0.86 },
                ]}
              >
                <GameCardPreview id={game.id} />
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
      <HomeAmbientLayer screenWidth={width} />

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
                <Circle cx="50" cy="50" r="48" fill="#FFF2B3" opacity="0.18" />
                <Circle cx="50" cy="50" r="35" fill="#FFF5C2" opacity="0.32" />
                <Circle cx="50" cy="50" r="22" fill="#FFF9D6" opacity="0.46" />
              </Svg>
              <WhitMascot
                mood="wave"
                size={mascotSize}
                interactive
                cycleAccessoryOnTap
              />
            </View>

            <AnimatedSignpost width={signW} height={signH} fontSize={29} />

            {renderPlayWithWhitButton()}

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
                width={isTablet ? 220 : 176}
                height={isTablet ? 220 : 176}
                viewBox="0 0 100 100"
                style={styles.sunHaloSvg}
                pointerEvents="none"
              >
                <Circle cx="50" cy="50" r="48" fill="#FFF2B3" opacity="0.16" />
                <Circle cx="50" cy="50" r="35" fill="#FFF5C2" opacity="0.30" />
                <Circle cx="50" cy="50" r="22" fill="#FFF9D6" opacity="0.42" />
              </Svg>
              <WhitMascot
                mood="wave"
                size={mascotSize}
                interactive
                cycleAccessoryOnTap
                allowScroll
              />
            </View>
            <AnimatedSignpost
              width={signW}
              height={signH}
              fontSize={isTablet ? 30 : undefined}
            />
            {renderPlayWithWhitButton()}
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
  adventureBtnWrap: {
    marginTop: 10,
    width: '100%',
    maxWidth: 368,
    alignSelf: 'center',
  },
  adventureBtnWrapLandscape: {
    marginTop: 8,
    width: '100%',
    maxWidth: 310,
  },
  heroPlaqueWrapTablet: {
    maxWidth: 410,
  },
  adventurePlaque: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#3A9A4E',
    borderRadius: 24,
    borderWidth: 3.5,
    borderColor: '#1E5229',
    borderBottomWidth: 8,
    paddingHorizontal: 9,
    paddingVertical: 8,
    position: 'relative',
    shadowColor: '#184721',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.28,
    shadowRadius: 10,
    elevation: 7,
  },
  adventurePlaqueTablet: {
    borderRadius: 26,
    paddingHorizontal: 11,
    paddingVertical: 9,
    borderBottomWidth: 9,
    gap: 12,
  },
  adventurePlaqueSheen: {
    position: 'absolute',
    top: 3,
    left: 14,
    right: 14,
    height: 11,
    borderRadius: 999,
    backgroundColor: 'rgba(235, 255, 224, 0.24)',
  },
  heroArtFrame: {
    borderRadius: 15,
    borderWidth: 2.5,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#FFF9EC',
    shadowColor: '#3A2310',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  adventureArtFrame: {
    borderColor: '#FFE078',
  },
  toyboxArtFrame: {
    borderColor: '#A96B2C',
  },
  heroArtImg: {
    width: '100%',
    height: '100%',
  },
  adventurePlayCorner: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#FFE26A',
    borderWidth: 2,
    borderColor: COLORS.woodDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  adventureBtnTitle: {
    fontSize: 16.5,
    fontWeight: '900',
    color: '#FFFDF5',
    letterSpacing: 0.2,
    textShadowColor: 'rgba(18, 58, 25, 0.42)',
    textShadowOffset: { width: 0, height: 1.5 },
    textShadowRadius: 1.5,
  },
  adventureBtnSub: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#E8FCEB',
    marginTop: 1,
    flexShrink: 1,
  },
  adventureMiniStars: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: '#FFF9DF',
    borderRadius: 999,
    borderWidth: 2,
    borderColor: '#1E5229',
    borderBottomWidth: 3.5,
    paddingHorizontal: 7,
    paddingVertical: 4,
  },
  toyboxBtnWrap: {
    marginTop: 9,
    width: '100%',
    maxWidth: 368,
    alignSelf: 'center',
  },
  starPlaque: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#F3D8A4',
    paddingHorizontal: 9,
    paddingVertical: 8,
    borderRadius: 24,
    borderWidth: 3.5,
    borderColor: '#6D431D',
    borderBottomWidth: 8,
    position: 'relative',
    shadowColor: '#3D220D',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.22,
    shadowRadius: 8,
    elevation: 6,
  },
  starPlaqueTablet: {
    paddingHorizontal: 11,
    paddingVertical: 9,
    borderRadius: 26,
    borderBottomWidth: 9,
    gap: 12,
  },
  toyboxPlaqueSheen: {
    position: 'absolute',
    top: 3,
    left: 14,
    right: 14,
    height: 11,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 252, 238, 0.45)',
  },
  starPlaqueGiftGlow: {
    borderColor: '#C48116',
    backgroundColor: '#FFEBA8',
  },
  toyboxBtnLabel: {
    fontSize: 15.5,
    fontWeight: '900',
    color: COLORS.woodDark,
    letterSpacing: 0.2,
  },
  toyboxBtnSub: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#885420',
    marginTop: 1,
  },
  toyboxBtnSubNew: {
    color: '#B85A0E',
    fontWeight: '900',
  },
  toyboxStarChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFF9DF',
    borderWidth: 2.5,
    borderColor: '#D6972A',
    borderBottomWidth: 4,
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  newGiftDot: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 15,
    height: 15,
    borderRadius: 7.5,
    backgroundColor: '#F4C542',
    borderWidth: 2.5,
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
  plaqueInner: {
    width: '100%',
    height: 106,
    borderRadius: 20,
    borderWidth: 2.5,
    borderColor: 'rgba(74, 53, 37, 0.26)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 7,
    overflow: 'hidden',
  },
  plaqueInnerTablet: {
    height: 136,
    borderRadius: 22,
    marginBottom: 9,
  },
  plaqueInnerLandscape: {
    height: 100,
    borderRadius: 18,
    marginBottom: 6,
  },
  gameIconArtWrap: {
    width: '100%',
    height: '100%',
    position: 'relative',
  },
  gameIconArt: {
    width: '100%',
    height: '100%',
  },
  gameIconSheen: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 16,
    backgroundColor: 'rgba(255, 253, 240, 0.14)',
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
    flexWrap: 'nowrap',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 249, 236, 0.92)',
    borderRadius: 999,
    borderWidth: 2.5,
    borderColor: COLORS.woodBorder,
    borderBottomWidth: 5,
    padding: 3,
    gap: 2,
    maxWidth: '100%',
  },
  catBarTablet: {
    padding: 5,
    gap: 6,
  },
  catPill: {
    paddingVertical: 7,
    paddingHorizontal: 8,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  catPillTablet: {
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  catPillText: {
    fontSize: 11.5,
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
