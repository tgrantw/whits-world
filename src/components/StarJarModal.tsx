import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  ImageSourcePropType,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';
import { STORYBOOK_ASSETS, STORYBOOK_GAME_ICONS } from '../assets/assetMap';
import { useApp } from '../context/AppContext';
import { useResponsive } from '../hooks/useResponsive';
import { soundEngine } from '../services/sound';
import { COLORS } from '../theme';
import { StoryIcon } from './StorybookIcons';
import { AnimatedZooAnimal, getAnimalWeight } from './AnimatedZooAnimal';
import { LockIcon, StarIcon } from './JungleArt';
import { SnapBurst } from './SnapBurst';
import { TactileButton } from './TactileButton';
import {
  isAccessoryUnlocked,
  WHIT_ACCESSORIES,
  WhitAccessoryId,
  WhitAccessorySvg,
} from './WhitAccessories';
import { WhitMascot } from './WhitMascot';
import { ExhibitAnimalKind, ZooExhibitAnimalSvg } from './ZooExhibitAnimals';

const JAR_STAR_SLOTS = [
  { x: 34, y: 78, r: 0.94 },
  { x: 56, y: 81, r: 1.0 },
  { x: 45, y: 70, r: 0.88 },
  { x: 67, y: 72, r: 0.86 },
  { x: 28, y: 63, r: 0.85 },
  { x: 52, y: 59, r: 0.94 },
  { x: 70, y: 58, r: 0.82 },
  { x: 38, y: 49, r: 0.88 },
  { x: 60, y: 47, r: 0.85 },
  { x: 48, y: 39, r: 0.9 },
  { x: 27, y: 46, r: 0.78 },
  { x: 71, y: 44, r: 0.78 },
  { x: 36, y: 36, r: 0.8 },
  { x: 62, y: 35, r: 0.8 },
  { x: 24, y: 74, r: 0.74 },
  { x: 75, y: 68, r: 0.74 },
  { x: 44, y: 84, r: 0.76 },
  { x: 29, y: 54, r: 0.74 },
  { x: 64, y: 65, r: 0.75 },
  { x: 49, y: 49, r: 0.76 },
  { x: 48, y: 29, r: 0.78 },
  { x: 57, y: 28, r: 0.72 },
];

interface StickerHabitatGroup {
  id: string;
  title: string;
  backdrop: ImageSourcePropType;
  bg: string;
  border: string;
  ribbonBg: string;
  titleColor: string;
  animals: { kind: ExhibitAnimalKind; label: string }[];
}

const STICKER_HABITATS: StickerHabitatGroup[] = [
  {
    id: 'clearing',
    title: 'Jungle Clearing',
    backdrop: STORYBOOK_ASSETS.bgClearing,
    bg: '#EFF8E8',
    border: '#5E9B56',
    ribbonBg: '#E7F6DC',
    titleColor: '#285C28',
    animals: [
      { kind: 'gorilla', label: 'Whit' },
      { kind: 'monkey', label: 'Monkey' },
      { kind: 'toucan', label: 'Toucan' },
      { kind: 'frog', label: 'Frog' },
    ],
  },
  {
    id: 'aquarium',
    title: 'Ocean Reef',
    backdrop: STORYBOOK_ASSETS.bgAquarium,
    bg: '#EAF7FC',
    border: '#4A99BC',
    ribbonBg: '#DEF4FC',
    titleColor: '#1E5B78',
    animals: [
      { kind: 'whale', label: 'Whale' },
      { kind: 'turtle', label: 'Turtle' },
      { kind: 'octopus', label: 'Octopus' },
      { kind: 'clownfish', label: 'Clownfish' },
    ],
  },
  {
    id: 'savanna',
    title: 'Sunlit Savanna',
    backdrop: STORYBOOK_ASSETS.bgSavanna,
    bg: '#FDF5DF',
    border: '#C9963A',
    ribbonBg: '#FFF1C9',
    titleColor: '#7C5112',
    animals: [
      { kind: 'giraffe', label: 'Giraffe' },
      { kind: 'elephant', label: 'Elephant' },
      { kind: 'lion', label: 'Lion' },
      { kind: 'zebra', label: 'Zebra' },
    ],
  },
  {
    id: 'sanctuary',
    title: 'Bamboo Sanctuary',
    backdrop: STORYBOOK_ASSETS.bgSanctuary,
    bg: '#F7EEF9',
    border: '#9A6FB3',
    ribbonBg: '#F4E5FA',
    titleColor: '#5B3973',
    animals: [
      { kind: 'panda', label: 'Panda' },
      { kind: 'tiger', label: 'Tiger' },
      { kind: 'hippo', label: 'Hippo' },
      { kind: 'flamingo', label: 'Flamingo' },
    ],
  },
  {
    id: 'arctic',
    title: 'Snowy Arctic',
    backdrop: STORYBOOK_ASSETS.bgArctic,
    bg: '#EAF5FB',
    border: '#5A9BC2',
    ribbonBg: '#E1F2FC',
    titleColor: '#1F5575',
    animals: [
      { kind: 'penguin', label: 'Penguin' },
      { kind: 'polarbear', label: 'Polar Bear' },
      { kind: 'seal', label: 'Seal' },
      { kind: 'puffin', label: 'Puffin' },
    ],
  },
  {
    id: 'farm',
    title: 'Sunny Farm',
    backdrop: STORYBOOK_ASSETS.bgFarm,
    bg: '#FBF4E1',
    border: '#C68942',
    ribbonBg: '#FCEFD2',
    titleColor: '#7A4C18',
    animals: [
      { kind: 'cow', label: 'Cow' },
      { kind: 'pig', label: 'Pig' },
      { kind: 'duck', label: 'Duck' },
      { kind: 'sheep', label: 'Sheep' },
    ],
  },
];

const TOTAL_STICKER_COUNT = STICKER_HABITATS.reduce(
  (sum, group) => sum + group.animals.length,
  0
);

export { MiniStarJarIcon } from './JungleArt';

/** Large interactive glowing Star Jar inside the Toybox modal (pure flat SVG for 60fps WebKit) */
const BigGlowingStarJar: React.FC<{
  starsEarned: number;
  size: number;
  shakeSignal: number;
  onTap: () => void;
}> = ({ starsEarned, size, shakeSignal, onTap }) => {
  const pulseAnim = useRef(new Animated.Value(0)).current;
  const shakeAnim = useRef(new Animated.Value(0)).current;
  const [burstKey, setBurstKey] = useState<number | null>(null);

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0,
          duration: 1800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulseAnim]);

  const runShake = () => {
    shakeAnim.setValue(0);
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 1, duration: 70, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -1, duration: 90, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0.7, duration: 80, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 70, useNativeDriver: true }),
    ]).start();
  };

  useEffect(() => {
    if (shakeSignal > 0) {
      runShake();
    }
  }, [shakeSignal]);

  const handlePress = () => {
    soundEngine.unlock();
    soundEngine.playStarCollect(Math.min(starsEarned, 5));
    runShake();
    setBurstKey(Date.now());
    onTap();
  };

  const rotate = shakeAnim.interpolate({
    inputRange: [-1, 1],
    outputRange: ['-7deg', '7deg'],
  });
  const glowScale = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.94, 1.08],
  });

  const visibleStars = Math.min(starsEarned, JAR_STAR_SLOTS.length);
  const jarH = Math.round(size * 1.15);
  const innerGlowOpacity =
    visibleStars > 0 ? Math.min(0.45, 0.22 + visibleStars * 0.015) : 0.16;

  return (
    <Pressable
      onPress={handlePress}
      accessibilityRole="button"
      accessibilityLabel={`Whit's Star Jar with ${starsEarned} stars`}
      style={[styles.bigJarPress, { width: size, height: jarH }]}
    >
      <Animated.View
        pointerEvents="none"
        style={[
          styles.bigJarAura,
          {
            width: size * 1.18,
            height: size * 1.18,
            borderRadius: (size * 1.18) / 2,
            transform: [{ scale: glowScale }],
          },
        ]}
      />

      <Animated.View style={{ transform: [{ rotate }] }}>
        <Svg width={size} height={jarH} viewBox="0 0 100 112">
          {/* Cozy floor shadow */}
          <Ellipse cx="50" cy="105" rx="34" ry="5.5" fill="rgba(78, 46, 18, 0.28)" />

          {/* Honey-wood cork lid */}
          <Rect
            x="30"
            y="6"
            width="40"
            height="14"
            rx="5"
            fill="#CE914E"
            stroke="#5D3A1A"
            strokeWidth="3"
          />
          <Rect x="32" y="8" width="36" height="5" rx="2.5" fill="#E8B878" />

          {/* Glass neck & warm rustic twine */}
          <Rect
            x="25"
            y="18"
            width="50"
            height="10"
            rx="4.5"
            fill="#F3FCFE"
            stroke="#5D3A1A"
            strokeWidth="2.8"
          />
          <Path
            d="M 27 25 Q 50 30 73 25"
            stroke="#D98B4C"
            strokeWidth="3.2"
            fill="none"
          />

          {/* Main hand-blown glass jar body */}
          <Path
            d="M 27 28 Q 14 33 14 49 L 14 86 Q 14 101 30 101 L 70 101 Q 86 101 86 86 L 86 49 Q 86 33 73 28 Z"
            fill="#E3F6FB"
            fillOpacity="0.82"
            stroke="#5D3A1A"
            strokeWidth="3.2"
            strokeLinejoin="round"
          />

          {/* Layered flat warm inner golden glow */}
          <Circle cx="50" cy="67" r="30" fill="#FFE67A" opacity={innerGlowOpacity} />
          <Circle cx="50" cy="67" r="19" fill="#FFF3B0" opacity={innerGlowOpacity + 0.14} />

          {visibleStars === 0 ? (
            <Path
              d="M 50 56 L 54 66 L 65 67.5 L 57 74.5 L 59 85 L 50 79.5 L 41 85 L 43 74.5 L 35 67.5 L 46 66 Z"
              fill="#FFE99B"
              stroke="#C9922A"
              strokeWidth="2.2"
              strokeDasharray="4 3"
              opacity="0.78"
            />
          ) : (
            JAR_STAR_SLOTS.slice(0, visibleStars).map((s, idx) => {
              const r = 8.8 * s.r;
              return (
                <Path
                  key={idx}
                  d={`M ${s.x} ${s.y - r} L ${s.x + r * 0.3} ${s.y - r * 0.3} L ${s.x + r} ${s.y - r * 0.2} L ${s.x + r * 0.46} ${s.y + r * 0.28} L ${s.x + r * 0.62} ${s.y + r * 0.94} L ${s.x} ${s.y + r * 0.56} L ${s.x - r * 0.62} ${s.y + r * 0.94} L ${s.x - r * 0.46} ${s.y + r * 0.28} L ${s.x - r} ${s.y - r * 0.2} L ${s.x - r * 0.3} ${s.y - r * 0.3} Z`}
                  fill={idx % 2 === 0 ? '#FFD94A' : '#FFE678'}
                  stroke="#A86910"
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                />
              );
            })
          )}

          {/* Crisp glass highlight reflection */}
          <Path
            d="M 24 44 Q 21 64 24 85"
            stroke="#FFFFFF"
            strokeWidth="5"
            strokeLinecap="round"
            opacity="0.88"
          />
          <Circle cx="76" cy="48" r="3.2" fill="#FFFFFF" opacity="0.8" />
        </Svg>
      </Animated.View>

      <View style={styles.jarCountPill}>
        <StarIcon size={16} color={COLORS.sunGold} />
        <Text style={styles.jarCountText}>{starsEarned}</Text>
      </View>

      {burstKey && (
        <View style={styles.jarBurstWrap} pointerEvents="none">
          <SnapBurst key={burstKey} size={size * 0.95} />
        </View>
      )}
    </Pressable>
  );
};

/**
 * Whit's Glowing Star Jar, Treehouse Dress-Up Toybox (10 looks up to 24 stars)
 * & Illustrated 24-Animal Living Zoo Sticker Album across all 6 worlds.
 */
export const StarJarModal: React.FC = () => {
  const {
    starJarVisible,
    closeStarJar,
    starsEarned,
    whitAccessory,
    collectedStickers,
    setWhitAccessory,
    openGame,
  } = useApp();
  const { isTablet } = useResponsive();

  const [activeTab, setActiveTab] = useState<'dressup' | 'stickers'>('dressup');
  const [whitCheering, setWhitCheering] = useState(false);
  const [jarShake, setJarShake] = useState(0);
  const [equipBurstKey, setEquipBurstKey] = useState<number | null>(null);
  const [stickerBurstMap, setStickerBurstMap] = useState<Record<string, number>>(
    {}
  );
  const cheerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (cheerTimerRef.current) clearTimeout(cheerTimerRef.current);
    };
  }, []);

  const triggerWhitCheer = () => {
    setWhitCheering(true);
    if (cheerTimerRef.current) clearTimeout(cheerTimerRef.current);
    cheerTimerRef.current = setTimeout(() => setWhitCheering(false), 950);
  };

  const handleSelectAccessory = (id: WhitAccessoryId, unlocked: boolean) => {
    soundEngine.unlock();
    if (!unlocked) {
      soundEngine.playGentleBounce();
      setJarShake((s) => s + 1);
      return;
    }
    setWhitAccessory(id);
    soundEngine.playGorillaGiggle();
    const meta = WHIT_ACCESSORIES.find((a) => a.id === id);
    if (meta) {
      soundEngine.speakWord(meta.label);
    }
    setEquipBurstKey(Date.now());
    triggerWhitCheer();
  };

  const handleStickerTap = (
    animal: ExhibitAnimalKind,
    label: string,
    collected: boolean
  ) => {
    soundEngine.unlock();
    if (!collected) {
      soundEngine.playGentleBounce();
      return;
    }
    soundEngine.playAnimalSound(animal);
    soundEngine.speakWord(animal === 'gorilla' ? 'Whit' : label);
    setStickerBurstMap((prev) => ({ ...prev, [animal]: Date.now() }));
  };

  const nextUnlockIdx = WHIT_ACCESSORIES.findIndex(
    (a) => a.starsRequired > starsEarned
  );
  const nextUnlock =
    nextUnlockIdx >= 0 ? WHIT_ACCESSORIES[nextUnlockIdx] : undefined;
  const prevMilestone =
    nextUnlockIdx > 0 ? WHIT_ACCESSORIES[nextUnlockIdx - 1].starsRequired : 0;
  const progressPct = nextUnlock
    ? Math.max(
        0.08,
        Math.min(
          1,
          (starsEarned - prevMilestone) /
            Math.max(1, nextUnlock.starsRequired - prevMilestone)
        )
      )
    : 1;

  const collectedCount = collectedStickers.length;

  return (
    <Modal
      visible={starJarVisible}
      transparent
      animationType="fade"
      onRequestClose={closeStarJar}
    >
      <View style={styles.backdrop}>
        {/* Carved Honey-Oak Wooden Treasure Chest Frame */}
        <View style={[styles.chestFrame, isTablet && styles.chestFrameTablet]}>
          <View style={[styles.chestRivet, styles.chestRivetTL]} pointerEvents="none" />
          <View style={[styles.chestRivet, styles.chestRivetTR]} pointerEvents="none" />
          <View style={[styles.chestRivet, styles.chestRivetBL]} pointerEvents="none" />
          <View style={[styles.chestRivet, styles.chestRivetBR]} pointerEvents="none" />

          <View style={[styles.sheet, isTablet && styles.sheetTablet]}>
            {/* Carved Wooden Top Header Bar */}
            <View style={styles.topRow}>
              <View style={styles.titlePlaque}>
                <View style={styles.titlePlaqueSheen} pointerEvents="none" />
                <View style={styles.titleChestThumb}>
                  <Image
                    source={STORYBOOK_ASSETS.iconToybox}
                    style={styles.fillImg}
                    resizeMode="cover"
                  />
                </View>
                <Text style={[styles.titlePlaqueText, isTablet && { fontSize: 18 }]}>
                  Whit’s Toybox
                </Text>
                <View style={styles.titleStarBadge}>
                  <StarIcon size={14} filled />
                  <Text style={styles.titleStarBadgeText}>{starsEarned}</Text>
                </View>
              </View>

              <TactileButton
                onPress={closeStarJar}
                accessibilityLabel="Close Whit's Toybox"
              >
                <View style={[styles.closeBtn, isTablet && styles.closeBtnTablet]}>
                  <StoryIcon name="close" size={isTablet ? 19 : 16} color="#FFF9EC" />
                </View>
              </TactileButton>
            </View>

            {/* Tactile Carved-Wood Tab Bar: Star Jar & Hats vs Zoo Stickers */}
            <View style={styles.tabTrack}>
              <TactileButton
                onPress={() => {
                  soundEngine.playPop();
                  setActiveTab('dressup');
                }}
                accessibilityLabel="Whit's Hats and Star Jar tab"
                style={{ flex: 1 }}
              >
                <View
                  style={[
                    styles.tabBtn,
                    !isTablet && styles.tabBtnPhone,
                    activeTab === 'dressup' && styles.tabBtnActive,
                  ]}
                >
                  <StoryIcon name="star" size={isTablet ? 16 : 14} />
                  <Text
                    style={[
                      styles.tabText,
                      !isTablet && styles.tabTextPhone,
                      activeTab === 'dressup' && styles.tabTextActive,
                    ]}
                    numberOfLines={1}
                  >
                    Star Jar & Hats
                  </Text>
                </View>
              </TactileButton>
              <TactileButton
                onPress={() => {
                  soundEngine.playPop();
                  setActiveTab('stickers');
                }}
                accessibilityLabel="Zoo Sticker Album tab"
                style={{ flex: 1 }}
              >
                <View
                  style={[
                    styles.tabBtn,
                    !isTablet && styles.tabBtnPhone,
                    activeTab === 'stickers' && styles.tabBtnActive,
                  ]}
                >
                  <StoryIcon name="leaf" size={isTablet ? 16 : 14} />
                  <Text
                    style={[
                      styles.tabText,
                      !isTablet && styles.tabTextPhone,
                      activeTab === 'stickers' && styles.tabTextActive,
                    ]}
                    numberOfLines={1}
                  >
                    {isTablet
                      ? `Zoo Stickers (${collectedCount}/${TOTAL_STICKER_COUNT})`
                      : `Stickers (${collectedCount}/${TOTAL_STICKER_COUNT})`}
                  </Text>
                </View>
              </TactileButton>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.scrollContent}
            >
              {activeTab === 'dressup' ? (
                <>
                  {/* Hand-Painted Watercolor Treehouse Toybox Stage: Whit + Glowing Star Jar */}
                  <View style={styles.stageWoodBorder}>
                    <View
                      style={[styles.heroStage, isTablet && styles.heroStageTablet]}
                    >
                      <Image
                        source={STORYBOOK_ASSETS.bgToyboxNook}
                        style={styles.stageBgImg}
                        resizeMode="cover"
                      />
                      <View style={styles.stageSoftGlow} pointerEvents="none" />

                      <View style={styles.whitStageSpot}>
                        <View style={styles.stageFloorShadow} pointerEvents="none" />
                        <WhitMascot
                          mood={whitCheering ? 'cheer' : 'wave'}
                          size={isTablet ? 168 : 136}
                          interactive
                          cycleAccessoryOnTap
                        />
                        {equipBurstKey && (
                          <View style={styles.equipBurstWrap} pointerEvents="none">
                            <SnapBurst
                              key={equipBurstKey}
                              size={isTablet ? 160 : 126}
                            />
                          </View>
                        )}
                      </View>

                      <BigGlowingStarJar
                        starsEarned={starsEarned}
                        size={isTablet ? 128 : 104}
                        shakeSignal={jarShake}
                        onTap={triggerWhitCheer}
                      />
                    </View>
                  </View>

                  {/* Visual Next-Hat Progress Meter */}
                  <View style={styles.progressBar}>
                    {nextUnlock ? (
                      <>
                        <View style={styles.miniPreviewChip}>
                          <WhitAccessorySvg accessory={nextUnlock.id} size={26} />
                        </View>
                        <View style={{ flex: 1, gap: 5 }}>
                          <View style={styles.progressHeaderRow}>
                            <Text style={styles.progressText} numberOfLines={1}>
                              Next: <Text style={styles.progressStrong}>{nextUnlock.label}</Text>
                            </Text>
                            <Text style={styles.progressRemaining}>
                              {nextUnlock.starsRequired - starsEarned}{' '}
                              {nextUnlock.starsRequired - starsEarned === 1 ? 'star left!' : 'stars left!'}
                            </Text>
                          </View>
                          <View style={styles.meterTrack}>
                            <View
                              style={[
                                styles.meterFill,
                                { width: `${Math.round(progressPct * 100)}%` },
                              ]}
                            />
                          </View>
                        </View>
                      </>
                    ) : (
                      <>
                        <StoryIcon name="medal" size={20} />
                        <Text style={styles.progressText}>
                          All {WHIT_ACCESSORIES.length} of Whit’s hats & props unlocked!
                        </Text>
                      </>
                    )}
                  </View>

                  {/* Cozy Wooden Toybox Dress-Up Shelf */}
                  <View
                    style={[
                      styles.shelfContainer,
                      !isTablet && styles.shelfContainerPhone,
                    ]}
                  >
                    <View style={styles.toyboxGrid}>
                      {WHIT_ACCESSORIES.map((item) => {
                        const unlocked = isAccessoryUnlocked(item.id, starsEarned);
                        const selected = whitAccessory === item.id;

                        return (
                          <TactileButton
                            key={item.id}
                            onPress={() => handleSelectAccessory(item.id, unlocked)}
                            accessibilityLabel={
                              unlocked
                                ? `Put ${item.label} on Whit`
                                : `${item.label} unlocks at ${item.starsRequired} stars`
                            }
                            style={[
                              styles.toyCellWrap,
                              isTablet && styles.toyCellWrapTablet,
                            ]}
                          >
                            <View
                              style={[
                                styles.toyCard,
                                {
                                  backgroundColor: unlocked
                                    ? item.cardBg
                                    : '#ECE2CE',
                                  borderColor: selected
                                    ? '#D69112'
                                    : unlocked
                                    ? item.cardBorder
                                    : '#B9A383',
                                },
                                selected && styles.toyCardSelected,
                                !unlocked && styles.toyCardLocked,
                              ]}
                            >
                              <View
                                style={[
                                  styles.toyArtCircle,
                                  selected && styles.toyArtCircleSelected,
                                  !unlocked && { opacity: 0.48 },
                                ]}
                              >
                                <WhitAccessorySvg
                                  accessory={item.id}
                                  size={isTablet ? 52 : 44}
                                />
                              </View>

                              {unlocked ? (
                                <Text
                                  style={[
                                    styles.toyLabel,
                                    !isTablet && styles.toyLabelPhone,
                                  ]}
                                  numberOfLines={1}
                                  adjustsFontSizeToFit
                                  minimumFontScale={0.82}
                                >
                                  {item.label}
                                </Text>
                              ) : (
                                <View style={styles.lockCostPill}>
                                  <LockIcon size={11} color={COLORS.woodDark} />
                                  <StarIcon size={12} color={COLORS.sunGold} />
                                  <Text style={styles.lockCostText}>
                                    {item.starsRequired}
                                  </Text>
                                </View>
                              )}

                              {selected && (
                                <View style={styles.equippedCheck}>
                                  <StoryIcon name="check" size={12} color="#FFFFFF" />
                                </View>
                              )}
                            </View>
                          </TactileButton>
                        );
                      })}
                    </View>
                  </View>
                </>
              ) : (
                /* Illustrated 24-Animal Living Zoo Sticker Album across 6 Hand-Painted Worlds */
                <View style={styles.albumWrap}>
                  <View style={styles.albumBanner}>
                    <View style={styles.albumBannerHeader}>
                      <StarIcon size={18} color={COLORS.sunGold} />
                      <Text style={styles.albumBannerText}>
                        {collectedCount >= TOTAL_STICKER_COUNT
                          ? 'You collected every friend across all 6 worlds! Tap any animal to hear them!'
                          : `Play games to collect all ${TOTAL_STICKER_COUNT} friends across 6 worlds! Tap collected animals to hear them!`}
                      </Text>
                    </View>
                    <TactileButton
                      onPress={() => {
                        soundEngine.unlock();
                        soundEngine.speakWord('Zoo Playground!');
                        closeStarJar();
                        openGame('zoo-playground', true);
                      }}
                      accessibilityLabel="Play with your stickers in Zoo Playground"
                      style={styles.playgroundCtaWrap}
                    >
                      <View style={styles.playgroundCta}>
                        <View style={styles.playgroundCtaSheen} pointerEvents="none" />
                        <View style={styles.playgroundThumb}>
                          <Image
                            source={STORYBOOK_GAME_ICONS['zoo-playground']}
                            style={styles.fillImg}
                            resizeMode="cover"
                          />
                        </View>
                        <Text
                          style={[
                            styles.playgroundCtaText,
                            !isTablet && { fontSize: 12.5 },
                          ]}
                        >
                          Play With Stickers in Zoo Playground!
                        </Text>
                      </View>
                    </TactileButton>
                  </View>

                  {STICKER_HABITATS.map((group) => {
                    const groupFound = group.animals.filter((a) =>
                      collectedStickers.includes(a.kind)
                    ).length;
                    const groupComplete = groupFound === group.animals.length;

                    return (
                      <View
                        key={group.id}
                        style={[
                          styles.habitatSection,
                          {
                            backgroundColor: group.bg,
                            borderColor: group.border,
                          },
                        ]}
                      >
                        {/* Real hand-painted watercolor habitat landscape backdrop */}
                        <Image
                          source={group.backdrop}
                          style={styles.habitatBgImg}
                          resizeMode="cover"
                        />
                        <View style={styles.habitatBgVeil} pointerEvents="none" />

                        <View style={styles.habitatHeaderRow}>
                          <View
                            style={[
                              styles.habitatTitleRibbon,
                              {
                                backgroundColor: group.ribbonBg,
                                borderColor: group.border,
                              },
                            ]}
                          >
                            <Text
                              style={[
                                styles.habitatTitle,
                                { color: group.titleColor },
                              ]}
                            >
                              {group.title}
                            </Text>
                          </View>

                          <View
                            style={[
                              styles.habitatCountChip,
                              groupComplete && styles.habitatCountChipDone,
                            ]}
                          >
                            <StarIcon size={12} filled={groupComplete} />
                            <Text style={styles.habitatCountText}>
                              {groupFound}/{group.animals.length}
                            </Text>
                          </View>
                        </View>

                        <View style={styles.stickerRow}>
                          {group.animals.map((entry, idx) => {
                            const collected = collectedStickers.includes(entry.kind);
                            const sz = isTablet ? 76 : 58;
                            return (
                              <Pressable
                                key={entry.kind}
                                onPress={() =>
                                  handleStickerTap(entry.kind, entry.label, collected)
                                }
                                accessibilityRole="button"
                                accessibilityLabel={
                                  collected
                                    ? `Tap ${entry.label} sticker`
                                    : `${entry.label} sticker not found yet`
                                }
                                style={({ pressed }) => [
                                  styles.stickerSlot,
                                  collected && styles.stickerSlotCollected,
                                  pressed && { transform: [{ scale: 0.94 }] },
                                ]}
                              >
                                <View style={styles.stickerArtWrap}>
                                  {collected ? (
                                    <AnimatedZooAnimal
                                      state="idle"
                                      size={sz}
                                      seed={idx + 3}
                                      weight={getAnimalWeight(entry.kind)}
                                      silentTap
                                    >
                                      <ZooExhibitAnimalSvg
                                        animal={entry.kind}
                                        size={sz}
                                      />
                                    </AnimatedZooAnimal>
                                  ) : (
                                    <View style={{ opacity: 0.42 }}>
                                      <ZooExhibitAnimalSvg
                                        animal={entry.kind}
                                        size={sz}
                                        silhouette
                                      />
                                    </View>
                                  )}
                                  {stickerBurstMap[entry.kind] && (
                                    <View
                                      style={styles.stickerBurstWrap}
                                      pointerEvents="none"
                                    >
                                      <SnapBurst
                                        key={stickerBurstMap[entry.kind]}
                                        size={isTablet ? 90 : 72}
                                      />
                                    </View>
                                  )}
                                </View>
                                <Text
                                  style={[
                                    styles.stickerLabel,
                                    !collected && styles.stickerLabelLocked,
                                  ]}
                                  numberOfLines={1}
                                >
                                  {collected ? entry.label : '?'}
                                </Text>
                              </Pressable>
                            );
                          })}
                        </View>
                      </View>
                    );
                  })}
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: COLORS.overlay,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 12,
  },
  chestFrame: {
    width: '100%',
    maxWidth: 468,
    maxHeight: '92%',
    backgroundColor: '#B87A3E',
    borderRadius: 36,
    borderWidth: 4,
    borderColor: '#543217',
    borderBottomWidth: 10,
    padding: 8,
    position: 'relative',
    shadowColor: '#2B1B0E',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.34,
    shadowRadius: 24,
    elevation: 18,
  },
  chestFrameTablet: {
    maxWidth: 664,
    borderRadius: 40,
    padding: 10,
    borderBottomWidth: 11,
  },
  chestRivet: {
    position: 'absolute',
    width: 11,
    height: 11,
    borderRadius: 5.5,
    backgroundColor: '#FFE084',
    borderWidth: 2,
    borderColor: '#5E3817',
    zIndex: 40,
  },
  chestRivetTL: { top: 8, left: 10 },
  chestRivetTR: { top: 8, right: 10 },
  chestRivetBL: { bottom: 8, left: 10 },
  chestRivetBR: { bottom: 8, right: 10 },
  sheet: {
    width: '100%',
    maxHeight: '100%',
    flexShrink: 1,
    backgroundColor: '#FFF9EC',
    borderRadius: 27,
    borderWidth: 2.5,
    borderColor: '#7A4D23',
    padding: 14,
    overflow: 'hidden',
  },
  sheetTablet: {
    padding: 18,
    borderRadius: 30,
  },
  fillImg: {
    width: '100%',
    height: '100%',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 10,
  },
  titlePlaque: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    backgroundColor: '#C58442',
    borderRadius: 20,
    borderWidth: 3,
    borderColor: '#563417',
    borderBottomWidth: 6,
    paddingLeft: 6,
    paddingRight: 10,
    paddingVertical: 5,
    position: 'relative',
    shadowColor: '#3A210D',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 4,
  },
  titlePlaqueSheen: {
    position: 'absolute',
    top: 2,
    left: 14,
    right: 14,
    height: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 240, 206, 0.28)',
  },
  titleChestThumb: {
    width: 32,
    height: 32,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: '#FFE084',
    overflow: 'hidden',
    backgroundColor: '#FFF9EC',
  },
  titlePlaqueText: {
    fontSize: 16,
    fontWeight: '900',
    color: '#FFFDF5',
    letterSpacing: 0.25,
    textShadowColor: '#593315',
    textShadowOffset: { width: 0, height: 1.5 },
    textShadowRadius: 1,
  },
  titleStarBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#FFF8DE',
    borderRadius: 999,
    borderWidth: 2,
    borderColor: '#D6972A',
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  titleStarBadgeText: {
    fontSize: 13.5,
    fontWeight: '900',
    color: COLORS.woodDark,
  },
  closeBtn: {
    width: 42,
    height: 42,
    borderRadius: 16,
    backgroundColor: COLORS.papaya,
    borderWidth: 3,
    borderColor: COLORS.woodDark,
    borderBottomWidth: 5,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#4A3525',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.18,
    shadowRadius: 5,
    elevation: 4,
  },
  closeBtnTablet: {
    width: 46,
    height: 46,
    borderRadius: 18,
  },
  tabTrack: {
    flexDirection: 'row',
    backgroundColor: '#DFC394',
    borderRadius: 20,
    borderWidth: 2.5,
    borderColor: '#9C6D38',
    padding: 4,
    gap: 6,
    marginBottom: 12,
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    paddingHorizontal: 8,
    borderRadius: 15,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  tabBtnPhone: {
    gap: 4,
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  tabBtnActive: {
    backgroundColor: '#FFFDF5',
    borderColor: '#D49A2E',
    borderBottomWidth: 4.5,
    shadowColor: '#5C3D20',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18,
    shadowRadius: 5,
    elevation: 3,
  },
  tabText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#6E4A24',
  },
  tabTextPhone: {
    fontSize: 12,
  },
  tabTextActive: {
    color: COLORS.woodDark,
    fontWeight: '900',
  },
  scrollContent: {
    paddingBottom: 8,
  },
  /* Watercolor Treehouse Toybox Stage */
  stageWoodBorder: {
    borderRadius: 26,
    borderWidth: 3.5,
    borderColor: '#7A4D23',
    borderBottomWidth: 6,
    backgroundColor: '#D9A76A',
    padding: 3,
    marginBottom: 10,
    shadowColor: '#4A2B12',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.18,
    shadowRadius: 8,
    elevation: 5,
  },
  heroStage: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-evenly',
    backgroundColor: '#F3E3C2',
    borderRadius: 21,
    paddingTop: 22,
    paddingBottom: 14,
    paddingHorizontal: 10,
    position: 'relative',
    overflow: 'hidden',
  },
  heroStageTablet: {
    paddingTop: 28,
    paddingBottom: 18,
    paddingHorizontal: 22,
  },
  stageBgImg: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
  },
  stageSoftGlow: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255, 248, 224, 0.08)',
  },
  whitStageSpot: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },
  stageFloorShadow: {
    position: 'absolute',
    bottom: 2,
    width: '74%',
    height: 14,
    borderRadius: 999,
    backgroundColor: 'rgba(72, 42, 16, 0.24)',
  },
  equipBurstWrap: {
    position: 'absolute',
    top: -12,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 25,
  },
  bigJarPress: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    marginBottom: 4,
  },
  bigJarAura: {
    position: 'absolute',
    backgroundColor: 'rgba(255, 232, 122, 0.34)',
  },
  jarCountPill: {
    position: 'absolute',
    bottom: -4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFF9EC',
    borderWidth: 2.5,
    borderColor: COLORS.woodDark,
    borderBottomWidth: 4,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 2,
    shadowColor: '#4A3525',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  jarCountText: {
    fontSize: 15,
    fontWeight: '900',
    color: COLORS.woodDark,
  },
  jarBurstWrap: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 30,
  },
  /* Visual Next-Hat Star Progress Meter */
  progressBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: '#FFF4CE',
    borderRadius: 20,
    borderWidth: 2.5,
    borderColor: '#D9A43E',
    borderBottomWidth: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 11,
  },
  progressHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  progressText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.woodDark,
    flexShrink: 1,
  },
  progressStrong: {
    fontWeight: '900',
    color: '#9C5B08',
  },
  progressRemaining: {
    fontSize: 11.5,
    fontWeight: '900',
    color: '#A8620B',
  },
  meterTrack: {
    width: '100%',
    height: 10,
    borderRadius: 999,
    backgroundColor: '#EAD5A4',
    borderWidth: 1.5,
    borderColor: '#B8893D',
    overflow: 'hidden',
  },
  meterFill: {
    height: '100%',
    backgroundColor: '#F5BC2E',
    borderRadius: 999,
  },
  miniPreviewChip: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFFDF7',
    borderWidth: 2,
    borderColor: '#D9A43E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  /* Cozy Wooden Shelf for Dress-Up Cubbies */
  shelfContainer: {
    backgroundColor: '#F3E4C6',
    borderRadius: 24,
    borderWidth: 2.5,
    borderColor: '#C9A46E',
    padding: 10,
  },
  shelfContainerPhone: {
    padding: 6,
    borderRadius: 20,
  },
  toyboxGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 10,
  },
  toyCellWrap: {
    width: '31.5%',
  },
  toyCellWrapTablet: {
    width: '23.5%',
  },
  toyCard: {
    borderRadius: 20,
    borderWidth: 2.5,
    borderBottomWidth: 6,
    paddingVertical: 9,
    paddingHorizontal: 5,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    position: 'relative',
    shadowColor: '#4A2B12',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.14,
    shadowRadius: 5,
    elevation: 3,
  },
  toyCardSelected: {
    borderWidth: 3.5,
    borderBottomWidth: 7,
    shadowColor: '#C48A18',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  toyCardLocked: {
    borderBottomWidth: 4,
  },
  toyArtCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(255, 253, 247, 0.92)',
    borderWidth: 2,
    borderColor: 'rgba(138, 94, 48, 0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  toyArtCircleSelected: {
    borderColor: '#E5B038',
    backgroundColor: '#FFFDF5',
  },
  toyLabel: {
    fontSize: 11.5,
    fontWeight: '900',
    color: COLORS.woodDark,
    textAlign: 'center',
  },
  toyLabelPhone: {
    fontSize: 10,
  },
  lockCostPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#FFF9EC',
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: '#C9A874',
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  lockCostText: {
    fontSize: 11,
    fontWeight: '900',
    color: COLORS.woodDark,
  },
  equippedCheck: {
    position: 'absolute',
    top: 5,
    right: 5,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#3A9A4E',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  /* Illustrated 24-Animal Living Zoo Sticker Album across 6 Worlds */
  albumWrap: {
    gap: 12,
  },
  albumBanner: {
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: 10,
    backgroundColor: '#FFF4CE',
    borderRadius: 22,
    borderWidth: 2.5,
    borderColor: '#D9A43E',
    borderBottomWidth: 5,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  albumBannerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  albumBannerText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.woodDark,
    lineHeight: 18,
  },
  habitatSection: {
    borderRadius: 24,
    borderWidth: 3,
    borderBottomWidth: 6,
    padding: 10,
    position: 'relative',
    overflow: 'hidden',
    shadowColor: '#3A210D',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.16,
    shadowRadius: 7,
    elevation: 4,
  },
  habitatBgImg: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
  },
  habitatBgVeil: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255, 252, 242, 0.34)',
  },
  habitatHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 9,
    zIndex: 4,
  },
  habitatTitleRibbon: {
    borderRadius: 999,
    borderWidth: 2,
    paddingHorizontal: 12,
    paddingVertical: 4,
    shadowColor: '#3A210D',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 3,
    elevation: 2,
  },
  habitatTitle: {
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 0.3,
  },
  habitatCountChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255, 251, 238, 0.94)',
    borderRadius: 999,
    borderWidth: 2,
    borderColor: '#C99B4E',
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  habitatCountChipDone: {
    backgroundColor: '#FFF0B3',
    borderColor: '#D69112',
  },
  habitatCountText: {
    fontSize: 11.5,
    fontWeight: '900',
    color: COLORS.woodDark,
  },
  stickerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 7,
    zIndex: 4,
  },
  stickerSlot: {
    flex: 1,
    backgroundColor: 'rgba(255, 252, 244, 0.78)',
    borderRadius: 18,
    borderWidth: 2,
    borderColor: 'rgba(122, 82, 42, 0.28)',
    paddingVertical: 8,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  stickerSlotCollected: {
    backgroundColor: 'rgba(255, 253, 247, 0.96)',
    borderColor: '#D9A136',
    borderWidth: 2.5,
    borderBottomWidth: 5,
    shadowColor: '#4A2B12',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 6,
    elevation: 4,
  },
  stickerArtWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stickerBurstWrap: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 20,
  },
  stickerLabel: {
    fontSize: 11.5,
    fontWeight: '900',
    color: COLORS.woodDark,
  },
  stickerLabelLocked: {
    color: '#8D7254',
  },
  playgroundCtaWrap: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: 380,
  },
  playgroundCta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    backgroundColor: '#3A9A4E',
    borderRadius: 20,
    borderWidth: 3,
    borderColor: '#1B5226',
    borderBottomWidth: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    position: 'relative',
    shadowColor: '#184721',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.24,
    shadowRadius: 6,
    elevation: 5,
  },
  playgroundCtaSheen: {
    position: 'absolute',
    top: 2,
    left: 16,
    right: 16,
    height: 9,
    borderRadius: 999,
    backgroundColor: 'rgba(235, 255, 224, 0.24)',
  },
  playgroundThumb: {
    width: 34,
    height: 34,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: '#FFE078',
    overflow: 'hidden',
    backgroundColor: '#FFF9EC',
  },
  playgroundCtaText: {
    flexShrink: 1,
    fontSize: 13.5,
    fontWeight: '900',
    color: '#FFFDF5',
    textAlign: 'center',
    textShadowColor: 'rgba(18, 58, 25, 0.35)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 1,
  },
});
