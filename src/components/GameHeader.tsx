import React, { useEffect, useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useApp } from '../context/AppContext';
import { useResponsive } from '../hooks/useResponsive';
import { soundEngine } from '../services/sound';
import { COLORS, Difficulty } from '../theme';
import { HomeIcon, SoundIcon, StarIcon } from './JungleArt';
import { StoryIcon, StoryIconName } from './StorybookIcons';
import { TactileButton } from './TactileButton';

interface GameHeaderProps {
  totalSteps: number;
  completedSteps: number;
  /** Standardized 3-level difficulty adjuster (1=Easy, 2=Med, 3=Hard) */
  difficulty?: Difficulty;
  onDifficultyChange?: (next: Difficulty) => void;
  /** Optional warm title shown in the center pill for open-ended sandbox modes */
  centerTitle?: string;
  /** Optional custom storybook icon rendered next to centerTitle */
  centerIcon?: StoryIconName;
}

const DIFF_META: {
  level: Difficulty;
  shortLabel: string;
  a11yLabel: string;
  activeBg: string;
  activeBorder: string;
  activeText: string;
}[] = [
  {
    level: 1,
    shortLabel: 'Easy',
    a11yLabel: 'Easy difficulty',
    activeBg: '#5EA85C',
    activeBorder: '#346E36',
    activeText: '#FFFDF7',
  },
  {
    level: 2,
    shortLabel: 'Med',
    a11yLabel: 'Medium difficulty',
    activeBg: '#F4C542',
    activeBorder: '#A87018',
    activeText: '#4A3525',
  },
  {
    level: 3,
    shortLabel: 'Hard',
    a11yLabel: 'Hard difficulty',
    activeBg: '#DF7248',
    activeBorder: '#9C4222',
    activeText: '#FFFDF7',
  },
];

/**
 * Clean, uncluttered single top bar across all Whit's World games:
 * - Warm wooden Home button on left
 * - Stars + optional "Free Try" pill + persisted "Difficulty: Easy | Med | Hard" toggle in center
 * - Clean Audio toggle on right
 */
export const GameHeader: React.FC<GameHeaderProps> = ({
  totalSteps,
  completedSteps,
  difficulty,
  onDifficultyChange,
  centerTitle,
  centerIcon,
}) => {
  const {
    goHome,
    isMuted,
    toggleMute,
    activeGame,
    isSampleSession,
    isUnlocked,
    activeAdventure,
    isAdventureStopActive,
    getSavedDifficulty,
    saveGameDifficulty,
  } = useApp();
  const { isTablet } = useResponsive();

  // Sync the child's persisted game/stage difficulty once when entering a game
  const syncedGameRef = useRef<string | null>(null);
  useEffect(() => {
    if (!activeGame || difficulty === undefined || !onDifficultyChange) return;
    if (syncedGameRef.current === activeGame) return;
    syncedGameRef.current = activeGame;

    const saved = getSavedDifficulty(activeGame);
    if (saved !== difficulty) {
      onDifficultyChange(saved);
    }
  }, [activeGame, difficulty, getSavedDifficulty, onDifficultyChange]);

  const btnSize = isTablet ? 58 : 46;
  const starSize = isTablet
    ? totalSteps > 5
      ? 22
      : 26
    : totalSteps > 5
    ? 15
    : 18;

  const showAdventureBadge = Boolean(
    isAdventureStopActive && activeAdventure && activeAdventure.currentIndex < activeAdventure.stops.length
  );
  const showSampleBadge = isSampleSession && !isUnlocked && !showAdventureBadge;
  const hasCenterContent =
    showAdventureBadge ||
    showSampleBadge ||
    Boolean(centerTitle) ||
    totalSteps > 0 ||
    (difficulty !== undefined && Boolean(onDifficultyChange));

  return (
    <View style={[styles.header, isTablet && styles.headerTablet]}>
      {/* Left: Warm Terracotta Home Button */}
      <TactileButton
        onPress={goHome}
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

      {/* Center: Single Unified Translucent Top Pill (Adventure / Sample Tag + Title + Stars + Labeled Difficulty) */}
      {hasCenterContent ? (
        <View
          style={[
            styles.unifiedBar,
            isTablet ? styles.unifiedBarTablet : styles.unifiedBarPhone,
          ]}
        >
          {showAdventureBadge && activeAdventure && (
            <View style={[styles.adventurePill, { flexDirection: 'row', alignItems: 'center', gap: 4 }]}>
              <StoryIcon name="star" size={isTablet ? 14 : 12} />
              <Text style={[styles.adventurePillText, isTablet && { fontSize: 12.5 }]}>
                Page {activeAdventure.currentIndex + 1}/{activeAdventure.stops.length}
              </Text>
            </View>
          )}

          {showSampleBadge && (
            <View style={[styles.samplePill, { flexDirection: 'row', alignItems: 'center', gap: 4 }]}>
              <StoryIcon name="gift" size={isTablet ? 14 : 12} />
              <Text style={[styles.samplePillText, isTablet && { fontSize: 12.5 }]}>
                Free Try
              </Text>
            </View>
          )}

          {centerTitle ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              {centerIcon ? <StoryIcon name={centerIcon} size={isTablet ? 20 : 17} /> : null}
              <Text style={[styles.centerTitleText, isTablet && { fontSize: 18 }]}>
                {centerTitle}
              </Text>
            </View>
          ) : null}

          {/* Star Progress (compact counter pill for long 6–14 step rounds on phone) */}
          {totalSteps > 0 &&
            (totalSteps > (isTablet ? 7 : 5) ? (
              <View style={[styles.starCompactPill, isTablet && styles.starCompactPillTablet]}>
                <StarIcon size={isTablet ? 19 : 16} filled />
                <Text style={[styles.starCompactText, isTablet && styles.starCompactTextTablet]}>
                  {Math.min(completedSteps, totalSteps)} / {totalSteps}
                </Text>
                <View style={[styles.starCompactTrack, isTablet && { width: 52 }]}>
                  <View
                    style={[
                      styles.starCompactFill,
                      {
                        width: `${Math.round(
                          (Math.min(completedSteps, totalSteps) / Math.max(1, totalSteps)) * 100
                        )}%`,
                      },
                    ]}
                  />
                </View>
              </View>
            ) : (
              <View style={[styles.starsRow, isTablet && { gap: 5 }]}>
                {Array.from({ length: totalSteps }, (_, i) => (
                  <StarIcon key={i} size={starSize} filled={i < completedSteps} />
                ))}
              </View>
            ))}

        {difficulty !== undefined && onDifficultyChange && (
          <View style={[styles.diffGroup, isTablet && { gap: 7 }]}>
            {(isTablet || !showSampleBadge) && (
              <Text
                style={[
                  styles.diffLabel,
                  isTablet && styles.diffLabelTablet,
                ]}
              >
                Difficulty:
              </Text>
            )}
            <View style={[styles.diffTrack, isTablet && styles.diffTrackTablet]}>
              {DIFF_META.map((item) => {
                const active = difficulty === item.level;
                return (
                  <TactileButton
                    key={item.level}
                    onPress={() => {
                      if (difficulty !== item.level) {
                        soundEngine.playPop();
                        if (activeGame) {
                          saveGameDifficulty(activeGame, item.level);
                        }
                        onDifficultyChange(item.level);
                      }
                    }}
                    accessibilityLabel={item.a11yLabel}
                    style={{ minWidth: isTablet ? 60 : 46 }}
                  >
                    <View
                      style={[
                        styles.diffBtn,
                        isTablet && styles.diffBtnTablet,
                        active
                          ? {
                              backgroundColor: item.activeBg,
                              borderColor: item.activeBorder,
                            }
                          : styles.diffBtnInactive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.diffBtnText,
                          isTablet && styles.diffBtnTextTablet,
                          {
                            color: active ? item.activeText : COLORS.inkMuted,
                          },
                        ]}
                      >
                        {item.shortLabel}
                      </Text>
                    </View>
                  </TactileButton>
                );
              })}
            </View>
          </View>
        )}
      </View>
      ) : null}

      {/* Right: Clean Unclipped Audio Mute Button */}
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
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 6,
    width: '100%',
    maxWidth: 1220,
    alignSelf: 'center',
    zIndex: 40,
    gap: 8,
  },
  headerTablet: {
    paddingHorizontal: 28,
    paddingTop: 14,
    paddingBottom: 8,
    gap: 16,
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
  unifiedBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 249, 236, 0.92)',
    borderRadius: 24,
    borderWidth: 2.5,
    borderColor: 'rgba(74, 53, 37, 0.24)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    gap: 8,
    shadowColor: '#4A3525',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 4,
  },
  unifiedBarPhone: {
    flex: 1,
  },
  unifiedBarTablet: {
    flexGrow: 0,
    flexShrink: 1,
    flexBasis: 'auto',
    flexWrap: 'nowrap',
    borderRadius: 28,
    paddingHorizontal: 20,
    paddingVertical: 8,
    gap: 14,
  },
  adventurePill: {
    backgroundColor: '#E1F6D8',
    borderRadius: 999,
    borderWidth: 2,
    borderColor: '#3E8A47',
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  adventurePillText: {
    fontSize: 11.5,
    fontWeight: '900',
    color: '#1E5B2A',
  },
  samplePill: {
    backgroundColor: '#FFF0B3',
    borderRadius: 999,
    borderWidth: 1.8,
    borderColor: '#C98A18',
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  samplePillText: {
    fontSize: 11,
    fontWeight: '900',
    color: '#7A4800',
  },
  centerTitleText: {
    fontSize: 15,
    fontWeight: '900',
    color: COLORS.woodDark,
    letterSpacing: 0.2,
  },
  starsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  starCompactPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FFF5D1',
    borderRadius: 999,
    borderWidth: 1.8,
    borderColor: '#D49A28',
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  starCompactPillTablet: {
    gap: 7,
    paddingHorizontal: 11,
    paddingVertical: 4,
  },
  starCompactText: {
    fontSize: 12,
    fontWeight: '900',
    color: COLORS.woodDark,
  },
  starCompactTextTablet: {
    fontSize: 14,
  },
  starCompactTrack: {
    width: 38,
    height: 7,
    borderRadius: 999,
    backgroundColor: 'rgba(140, 91, 50, 0.18)',
    overflow: 'hidden',
  },
  starCompactFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: '#F4B936',
  },
  diffGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  diffLabel: {
    fontSize: 11.5,
    fontWeight: '800',
    color: COLORS.woodDark,
  },
  diffLabelTablet: {
    fontSize: 14,
  },
  diffTrack: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(227, 185, 126, 0.34)',
    padding: 3,
    borderRadius: 14,
  },
  diffTrackTablet: {
    gap: 6,
    padding: 4,
    borderRadius: 17,
  },
  diffBtn: {
    paddingHorizontal: 9,
    paddingVertical: 6.5,
    minHeight: 33,
    borderRadius: 11,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  diffBtnTablet: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    minHeight: 38,
    borderRadius: 13,
  },
  diffBtnInactive: {
    backgroundColor: 'transparent',
    borderColor: 'transparent',
  },
  diffBtnText: {
    fontSize: 12,
    fontWeight: '900',
  },
  diffBtnTextTablet: {
    fontSize: 14,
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
});
