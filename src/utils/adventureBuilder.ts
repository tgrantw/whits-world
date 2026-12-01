import { GameId, GAMES, GameMeta } from '../theme';

export type AdventureStopRole = 'warmup' | 'discover' | 'finale';

export interface AdventureStop {
  gameId: GameId;
  role: AdventureStopRole;
  roleLabel: string;
  isFreeSample: boolean;
}

export interface AdventureSession {
  id: string;
  title: string;
  stops: AdventureStop[];
  /** 0, 1, 2 for active stop; 3 when all stops are complete */
  currentIndex: number;
  /** Completed stop indices (0..2) */
  completedStops: number[];
  /** Previous stop index Whit should visually trot from when entering the trail */
  walkFromIndex: number | null;
  bonusClaimed: boolean;
  bonusSticker: string | null;
}

export interface AdventureBonusTreat {
  gameId: GameId;
  label: string;
  tagline: string;
  icon: 'paw' | 'palette' | 'music';
  bg: string;
  border: string;
}

export const ADVENTURE_BONUS_TREATS: AdventureBonusTreat[] = [
  {
    gameId: 'zoo-playground',
    label: 'Zoo Playground',
    tagline: 'Play with stickers',
    icon: 'paw',
    bg: '#D5F0C5',
    border: '#3E7A42',
  },
  {
    gameId: 'zoo-coloring',
    label: 'Zoo Coloring',
    tagline: 'Paint a friend',
    icon: 'palette',
    bg: '#FBD6E4',
    border: '#A84E73',
  },
  {
    gameId: 'zoo-band',
    label: 'Zoo Band',
    tagline: 'Play instruments',
    icon: 'music',
    bg: '#FFE1C2',
    border: '#B85A24',
  },
];

const ADVENTURE_TITLES = [
  'Sunny Jungle Trail',
  'Rainbow River Walk',
  'Starlight Zoo Quest',
  'Happy Savanna Stroll',
  'Giggle Canopy Path',
  'Cozy Meadow Walk',
];

// All 24 sticker-eligible zoo animals for the Grand Finale bonus friend reward
export const ALL_ADVENTURE_STICKER_ANIMALS = [
  'monkey',
  'toucan',
  'gorilla',
  'frog',
  'lion',
  'elephant',
  'giraffe',
  'panda',
  'zebra',
  'hippo',
  'tiger',
  'flamingo',
  'whale',
  'octopus',
  'turtle',
  'clownfish',
  'penguin',
  'polarbear',
  'seal',
  'puffin',
  'cow',
  'pig',
  'duck',
  'sheep',
];

// Curated developmental arc pools (all 17 round-completable games with CelebrationOverlay)
const WARMUP_POOL: GameId[] = [
  'shape-sorter',
  'jungle-jigsaw',
  'baby-match',
  'size-sorter',
  'animal-peekaboo',
  'color-line-match',
];

const DISCOVER_POOL: GameId[] = [
  'color-match',
  'number-count',
  'letter-safari',
  'trace-trail',
  'color-line-match',
  'number-line-match',
  'letter-line-match',
];

const FINALE_POOL: GameId[] = [
  'bubble-pop',
  'jungle-music',
  'jungle-picnic',
  'ball-pass',
  'arctic-catch',
  'animal-peekaboo',
  'baby-match',
  'size-sorter',
];

const ALL_ROUND_GAMES: GameId[] = [
  'shape-sorter',
  'color-match',
  'color-line-match',
  'number-count',
  'bubble-pop',
  'trace-trail',
  'jungle-music',
  'ball-pass',
  'letter-safari',
  'jungle-picnic',
  'jungle-jigsaw',
  'animal-peekaboo',
  'number-line-match',
  'letter-line-match',
  'baby-match',
  'size-sorter',
  'arctic-catch',
];

const GAME_MAP: Record<GameId, GameMeta> = GAMES.reduce((acc, g) => {
  acc[g.id] = g;
  return acc;
}, {} as Record<GameId, GameMeta>);

function pickWeightedCandidate(
  pool: GameId[],
  used: Set<GameId>,
  recent: Set<GameId>,
  isUnlocked: boolean,
  canPlayFreeSample: (id: GameId) => boolean,
  allowFreeSample: boolean
): { gameId: GameId; isFreeSample: boolean } | null {
  const freshFree: GameId[] = [];
  const staleFree: GameId[] = [];
  const freshSample: GameId[] = [];
  const staleSample: GameId[] = [];

  for (const id of pool) {
    if (used.has(id)) continue;
    const meta = GAME_MAP[id];
    if (!meta) continue;

    if (meta.isFree || isUnlocked) {
      if (recent.has(id)) {
        staleFree.push(id);
      } else {
        freshFree.push(id);
      }
    } else if (allowFreeSample && canPlayFreeSample(id)) {
      if (recent.has(id)) {
        staleSample.push(id);
      } else {
        freshSample.push(id);
      }
    }
  }

  // On Starter Pack, gently highlight 1 available Daily Free Try if fresh samples exist (~50% chance on that slot)
  if (!isUnlocked && allowFreeSample && freshSample.length > 0 && (freshFree.length === 0 || Math.random() < 0.55)) {
    const chosen = freshSample[Math.floor(Math.random() * freshSample.length)];
    return { gameId: chosen, isFreeSample: true };
  }

  if (freshFree.length > 0) {
    const chosen = freshFree[Math.floor(Math.random() * freshFree.length)];
    return { gameId: chosen, isFreeSample: false };
  }
  if (staleFree.length > 0) {
    const chosen = staleFree[Math.floor(Math.random() * staleFree.length)];
    return { gameId: chosen, isFreeSample: false };
  }
  if (!isUnlocked && allowFreeSample && staleSample.length > 0) {
    const chosen = staleSample[Math.floor(Math.random() * staleSample.length)];
    return { gameId: chosen, isFreeSample: true };
  }
  return null;
}

export interface BuildAdventureOptions {
  isUnlocked: boolean;
  canPlayFreeSample: (id: GameId) => boolean;
  recentGameIds: GameId[];
  adventureIndex: number;
}

/**
 * Generates a balanced 3-stop Whit's World Guided Adventure:
 *   Stop 1: Warm-Up Puzzle  ->  Stop 2: Learning Discovery  ->  Stop 3: Playful Finale
 * Guarantees 100% playable stops (zero paywall dead-ends on Starter Pack, max 1 Free Try stop),
 * no duplicates within a trail, and smart variety away from the previous adventure.
 */
export function buildWhitAdventure(options: BuildAdventureOptions): AdventureSession {
  const { isUnlocked, canPlayFreeSample, recentGameIds, adventureIndex } = options;
  const used = new Set<GameId>();
  const recent = new Set<GameId>(recentGameIds);
  let sampleUsedCount = 0;

  const stopSpecs: {
    role: AdventureStopRole;
    roleLabel: string;
    pool: GameId[];
    preferSample: boolean;
  }[] = [
    { role: 'warmup', roleLabel: 'Puzzle Warm-Up', pool: WARMUP_POOL, preferSample: false },
    { role: 'discover', roleLabel: 'Discovery Time', pool: DISCOVER_POOL, preferSample: true },
    { role: 'finale', roleLabel: 'Playful Finale', pool: FINALE_POOL, preferSample: true },
  ];

  const stops: AdventureStop[] = [];

  for (const spec of stopSpecs) {
    const allowSample = !isUnlocked && sampleUsedCount === 0 && spec.preferSample;
    let picked = pickWeightedCandidate(
      spec.pool,
      used,
      recent,
      isUnlocked,
      canPlayFreeSample,
      allowSample
    );
    // Fallback to any playable round-based game if the role pool was exhausted
    if (!picked) {
      picked = pickWeightedCandidate(
        ALL_ROUND_GAMES,
        used,
        recent,
        isUnlocked,
        canPlayFreeSample,
        !isUnlocked && sampleUsedCount === 0
      );
    }
    if (picked) {
      used.add(picked.gameId);
      if (picked.isFreeSample) sampleUsedCount += 1;
      stops.push({
        gameId: picked.gameId,
        role: spec.role,
        roleLabel: spec.roleLabel,
        isFreeSample: picked.isFreeSample,
      });
    }
  }

  // Absolute safety fallback: ensure 3 stops even in unexpected states
  const guaranteedFree: GameId[] = ['shape-sorter', 'color-match', 'bubble-pop'];
  while (stops.length < 3) {
    const fallbackId = guaranteedFree.find((id) => !used.has(id)) ?? 'bubble-pop';
    used.add(fallbackId);
    stops.push({
      gameId: fallbackId,
      role: stops.length === 0 ? 'warmup' : stops.length === 1 ? 'discover' : 'finale',
      roleLabel:
        stops.length === 0
          ? 'Puzzle Warm-Up'
          : stops.length === 1
          ? 'Discovery Time'
          : 'Playful Finale',
      isFreeSample: false,
    });
  }

  const title = ADVENTURE_TITLES[adventureIndex % ADVENTURE_TITLES.length];

  return {
    id: `adv-${Date.now()}-${adventureIndex}`,
    title,
    stops,
    currentIndex: 0,
    completedStops: [],
    walkFromIndex: null,
    bonusClaimed: false,
    bonusSticker: null,
  };
}

export function pickNextBonusSticker(collectedStickers: string[]): string | null {
  const owned = new Set(collectedStickers);
  const uncollected = ALL_ADVENTURE_STICKER_ANIMALS.filter((a) => !owned.has(a));
  if (uncollected.length === 0) return null;
  return uncollected[Math.floor(Math.random() * uncollected.length)];
}
