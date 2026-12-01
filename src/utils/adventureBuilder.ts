import { GameId, GAMES, GameMeta } from '../theme';

export type AdventureStopRole = 'warmup' | 'discover' | 'finale';

export type StorybookId =
  | 'sunny-day'
  | 'rainbow-morning'
  | 'starlight-story'
  | 'happy-picnic'
  | 'big-zoo-walk'
  | 'jungle-surprise';

export type StorybookMood = 'day' | 'twilight';

export interface AdventureStop {
  gameId: GameId;
  role: AdventureStopRole;
  roleLabel: string;
  isFreeSample: boolean;
}

export interface AdventureSession {
  id: string;
  bookId: StorybookId;
  mood: StorybookMood;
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

export type StoryBackdropKey =
  | 'bgClearing'
  | 'bgAquarium'
  | 'bgSavanna'
  | 'bgSanctuary'
  | 'bgArctic'
  | 'bgFarm'
  | 'bgAdventureMap';

export interface StorybookDefinition {
  id: StorybookId;
  /** Must exactly match an existing ElevenLabs voice-story.mp3 title clip */
  title: string;
  /** Compact title for narrow phone top-bar pill (zero ellipsis truncation) */
  shortTitle: string;
  tagline: string;
  spineColor: string;
  spineDark: string;
  accentColor: string;
  backdropKey: StoryBackdropKey;
  featuredAnimal: StoryPageBeat['friendAnimal'];
  mood: StorybookMood;
  curatedStops: [GameId, GameId, GameId];
}

export const STORYBOOK_CATALOG: StorybookDefinition[] = [
  {
    id: 'sunny-day',
    title: 'Whit’s Sunny Day',
    shortTitle: 'Sunny Day',
    tagline: 'Morning Play',
    spineColor: '#2E6E40',
    spineDark: '#1F4D2C',
    accentColor: '#F5CB54',
    backdropKey: 'bgClearing',
    featuredAnimal: 'monkey',
    mood: 'day',
    curatedStops: ['shape-sorter', 'color-match', 'ball-pass'],
  },
  {
    id: 'rainbow-morning',
    title: 'Whit’s Rainbow Morning',
    shortTitle: 'Rainbow',
    tagline: 'Colors & Splash',
    spineColor: '#217488',
    spineDark: '#165261',
    accentColor: '#7BE0EE',
    backdropKey: 'bgAquarium',
    featuredAnimal: 'whale',
    mood: 'day',
    curatedStops: ['color-line-match', 'color-match', 'bubble-pop'],
  },
  {
    id: 'starlight-story',
    title: 'Whit’s Starlight Story',
    shortTitle: 'Starlight',
    tagline: 'Cozy Bedtime',
    spineColor: '#2D3570',
    spineDark: '#1C224D',
    accentColor: '#FAD972',
    backdropKey: 'bgSanctuary',
    featuredAnimal: 'panda',
    mood: 'twilight',
    curatedStops: ['baby-match', 'trace-trail', 'jungle-music'],
  },
  {
    id: 'happy-picnic',
    title: 'Whit’s Happy Picnic',
    shortTitle: 'Picnic',
    tagline: 'Yummy Treats',
    spineColor: '#A63D4E',
    spineDark: '#752734',
    accentColor: '#F7C66A',
    backdropKey: 'bgFarm',
    featuredAnimal: 'hippo',
    mood: 'day',
    curatedStops: ['number-count', 'jungle-picnic', 'arctic-catch'],
  },
  {
    id: 'big-zoo-walk',
    title: 'Whit’s Big Zoo Walk',
    shortTitle: 'Zoo Walk',
    tagline: 'Zoo Friends',
    spineColor: '#A95C2C',
    spineDark: '#783E1B',
    accentColor: '#F6CE68',
    backdropKey: 'bgAdventureMap',
    featuredAnimal: 'giraffe',
    mood: 'day',
    curatedStops: ['jungle-jigsaw', 'size-sorter', 'animal-peekaboo'],
  },
  {
    id: 'jungle-surprise',
    title: 'Whit’s Jungle Surprise',
    shortTitle: 'Surprise',
    tagline: 'ABCs & 123s',
    spineColor: '#694285',
    spineDark: '#492B60',
    accentColor: '#F5CF64',
    backdropKey: 'bgSavanna',
    featuredAnimal: 'lion',
    mood: 'day',
    curatedStops: ['letter-safari', 'number-line-match', 'letter-line-match'],
  },
];

export function getStorybookById(id?: StorybookId | null): StorybookDefinition {
  return (
    STORYBOOK_CATALOG.find((b) => b.id === id) ?? STORYBOOK_CATALOG[0]
  );
}

export const STORY_FINALE_LINE_1 =
  'Hooray! Whit found the golden treasure chest and made a brand-new friend!';
export const STORY_FINALE_LINE_2 = 'What a wonderful day in Whit’s World!';
export const STORY_FINALE_NARRATION = `${STORY_FINALE_LINE_1} ${STORY_FINALE_LINE_2}`;

export interface StoryPageBeat {
  chapterTag: string;
  backdropKey: StoryBackdropKey;
  friendAnimal:
    | 'monkey'
    | 'toucan'
    | 'frog'
    | 'lion'
    | 'elephant'
    | 'giraffe'
    | 'panda'
    | 'zebra'
    | 'hippo'
    | 'whale'
    | 'turtle'
    | 'penguin'
    | 'seal'
    | 'cow'
    | 'duck';
  friendName: string;
  openerLine: string;
  storyLine: string;
  promptLine: string;
  bodyNarration: string;
  doneLine: string;
}

interface RawGameStorySpec {
  backdropKey: StoryBackdropKey;
  friendAnimal: StoryPageBeat['friendAnimal'];
  friendName: string;
  action: string;
  promptLine: string;
  doneLine: string;
}

const GAME_STORY_SPECS: Partial<Record<GameId, RawGameStorySpec>> = {
  'shape-sorter': {
    backdropKey: 'bgClearing',
    friendAnimal: 'monkey',
    friendName: 'Monkey',
    action: 'Whit met Monkey beside the wooden zoo puzzles.',
    promptLine: 'Can you help place each animal home?',
    doneLine: 'Whit and Monkey snapped every wooden piece right into place!',
  },
  'jungle-jigsaw': {
    backdropKey: 'bgSavanna',
    friendAnimal: 'giraffe',
    friendName: 'Giraffe',
    action: 'Whit found Giraffe giggling over a mixed-up picture.',
    promptLine: 'Let’s piece the jungle puzzle together!',
    doneLine: 'Hooray! Giraffe’s picture puzzle looks brand new!',
  },
  'baby-match': {
    backdropKey: 'bgSavanna',
    friendAnimal: 'elephant',
    friendName: 'Elephant',
    action: 'Whit saw little baby animals looking for their mamas.',
    promptLine: 'Can you reunite each baby with Mama?',
    doneLine: 'Every baby animal gave Mama a big happy hug!',
  },
  'size-sorter': {
    backdropKey: 'bgFarm',
    friendAnimal: 'cow',
    friendName: 'Cow',
    action: 'Whit met Cow lining up big, medium, and tiny friends.',
    promptLine: 'Let’s sort the friends from small to tall!',
    doneLine: 'Cow cheered as every zoo friend stood in line!',
  },
  'animal-peekaboo': {
    backdropKey: 'bgClearing',
    friendAnimal: 'zebra',
    friendName: 'Zebra',
    action: 'Whit heard giggles hiding behind the leafy green bushes!',
    promptLine: 'Peek inside the bushes to find matching pairs!',
    doneLine: 'Peek-a-boo! Whit found every hiding friend!',
  },
  'color-match': {
    backdropKey: 'bgClearing',
    friendAnimal: 'toucan',
    friendName: 'Toucan',
    action: 'Whit spotted Toucan floating bright rainbow balloons!',
    promptLine: 'Can you tap the matching rainbow colors?',
    doneLine: 'Toucan and Whit filled the sky with bright colors!',
  },
  'color-line-match': {
    backdropKey: 'bgClearing',
    friendAnimal: 'frog',
    friendName: 'Frog',
    action: 'Whit found colorful crayons waiting on a sunlit table.',
    promptLine: 'Draw a path from each crayon to its match!',
    doneLine: 'Every single color found its happy matching friend!',
  },
  'number-count': {
    backdropKey: 'bgFarm',
    friendAnimal: 'duck',
    friendName: 'Duck',
    action: 'Whit heard little yellow ducks quacking by the pond!',
    promptLine: 'Let’s count the zoo friends together: 1, 2, 3!',
    doneLine: 'Whit counted every single duck without missing one!',
  },
  'number-line-match': {
    backdropKey: 'bgFarm',
    friendAnimal: 'duck',
    friendName: 'Duck',
    action: 'Whit discovered shiny number blocks in the meadow.',
    promptLine: 'Connect each number to the matching group!',
    doneLine: 'All the shiny numbers lined up in perfect order!',
  },
  'letter-safari': {
    backdropKey: 'bgSavanna',
    friendAnimal: 'lion',
    friendName: 'Lion',
    action: 'Whit waved to Lion guarding the wooden ABC blocks!',
    promptLine: 'Can you find each friendly letter on safari?',
    doneLine: 'Roar! Lion cheered for every letter you found!',
  },
  'letter-line-match': {
    backdropKey: 'bgSavanna',
    friendAnimal: 'lion',
    friendName: 'Lion',
    action: 'Whit found alphabet letters playing hide-and-seek.',
    promptLine: 'Match each letter with its animal friend!',
    doneLine: 'Lion smiled wide as every letter found its match!',
  },
  'trace-trail': {
    backdropKey: 'bgSanctuary',
    friendAnimal: 'panda',
    friendName: 'Panda',
    action: 'Whit met Panda tracing glowing golden stars in the sand.',
    promptLine: 'Follow the glowing star with your finger!',
    doneLine: 'Sparkles flew everywhere from your golden trail!',
  },
  'bubble-pop': {
    backdropKey: 'bgAquarium',
    friendAnimal: 'whale',
    friendName: 'Whale',
    action: 'Whit peeked into the sparkling blue reef with Whale!',
    promptLine: 'Pop the shiny bubbles floating up to the sun!',
    doneLine: 'Pop, pop, splash! Whale did a happy flip!',
  },
  'jungle-music': {
    backdropKey: 'bgClearing',
    friendAnimal: 'monkey',
    friendName: 'Monkey',
    action: 'Whit heard sweet xylophone notes ringing through the trees.',
    promptLine: 'Tap the colorful keys to play a happy song!',
    doneLine: 'The whole jungle danced to your cheerful tune!',
  },
  'jungle-picnic': {
    backdropKey: 'bgSanctuary',
    friendAnimal: 'hippo',
    friendName: 'Hippo',
    action: 'Whit spread out a red gingham picnic blanket with Hippo!',
    promptLine: 'Pass yummy treats to all the hungry zoo friends!',
    doneLine: 'Yum! Everyone had the happiest picnic in the zoo!',
  },
  'ball-pass': {
    backdropKey: 'bgSavanna',
    friendAnimal: 'lion',
    friendName: 'Lion',
    action: 'Whit bounced a bright soccer ball across the sunny grass!',
    promptLine: 'Roll the ball to Lion and kick a big goal!',
    doneLine: 'Goal!! Whit and Lion jumped for joy!',
  },
  'arctic-catch': {
    backdropKey: 'bgArctic',
    friendAnimal: 'penguin',
    friendName: 'Penguin',
    action: 'Whit slid across the sparkly snow to visit Penguin!',
    promptLine: 'Help Penguin catch the falling fish!',
    doneLine: 'Brrr-illiant! Penguin caught a frosty mountain of fish!',
  },
};

const PAGE_OPENERS = [
  'One sunny morning,',
  'Next along the path,',
  'At last, near the golden tree,',
];

const CHAPTER_TAGS = [
  'PAGE 1 OF 3 • MORNING',
  'PAGE 2 OF 3 • ADVENTURE',
  'PAGE 3 OF 3 • BIG SURPRISE',
];

const TWILIGHT_CHAPTER_TAGS = [
  'PAGE 1 OF 3 • TWILIGHT',
  'PAGE 2 OF 3 • STARLIGHT',
  'PAGE 3 OF 3 • LULLABY',
];

/** Returns a short, warm picture-book story beat for any adventure game & page index */
export function getStoryPageBeat(
  gameId: GameId,
  pageIndex: number,
  mood: StorybookMood = 'day'
): StoryPageBeat {
  const safeIdx = Math.max(0, Math.min(2, pageIndex));
  const spec = GAME_STORY_SPECS[gameId] ?? {
    backdropKey: 'bgAdventureMap' as StoryBackdropKey,
    friendAnimal: 'monkey' as const,
    friendName: 'Monkey',
    action: 'Whit waved to a friendly zoo pal along the trail.',
    promptLine: 'Let’s jump in and play together!',
    doneLine: 'Whit cheered with a big happy smile!',
  };

  return {
    chapterTag:
      mood === 'twilight' ? TWILIGHT_CHAPTER_TAGS[safeIdx] : CHAPTER_TAGS[safeIdx],
    backdropKey: spec.backdropKey,
    friendAnimal: spec.friendAnimal,
    friendName: spec.friendName,
    openerLine: PAGE_OPENERS[safeIdx],
    storyLine: `${PAGE_OPENERS[safeIdx]} ${spec.action}`,
    promptLine: spec.promptLine,
    bodyNarration: `${spec.action} ${spec.promptLine}`,
    doneLine: spec.doneLine,
  };
}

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

  const chosenBook =
    STORYBOOK_CATALOG[adventureIndex % STORYBOOK_CATALOG.length];

  return {
    id: `adv-${Date.now()}-${adventureIndex}`,
    bookId: chosenBook.id,
    mood: chosenBook.mood,
    title: chosenBook.title,
    stops,
    currentIndex: 0,
    completedStops: [],
    walkFromIndex: null,
    bonusClaimed: false,
    bonusSticker: null,
  };
}

/**
 * Opens one of Whit's 6 curated hardcover picture books with its authored 3-chapter arc.
 * On Starter Pack, preserves every free chapter and up to 1 available Daily Free Try
 * while seamlessly substituting free games for any other paid chapters (zero dead-ends).
 */
export function buildCuratedStorybook(
  bookId: StorybookId,
  options: {
    isUnlocked: boolean;
    canPlayFreeSample: (id: GameId) => boolean;
  }
): AdventureSession {
  const { isUnlocked, canPlayFreeSample } = options;
  const book = getStorybookById(bookId);
  const roles: { role: AdventureStopRole; roleLabel: string }[] = [
    { role: 'warmup', roleLabel: 'Chapter 1' },
    { role: 'discover', roleLabel: 'Chapter 2' },
    { role: 'finale', roleLabel: 'Chapter 3' },
  ];

  const used = new Set<GameId>();
  const freePool: GameId[] = [
    'shape-sorter',
    'color-match',
    'color-line-match',
    'number-count',
    'bubble-pop',
  ];

  let sampleUsedCount = 0;
  const stops: AdventureStop[] = [];

  for (let i = 0; i < book.curatedStops.length; i++) {
    const preferredId = book.curatedStops[i];
    const meta = GAME_MAP[preferredId];
    let finalId: GameId = preferredId;
    let isFreeSample = false;

    if (meta && (meta.isFree || isUnlocked)) {
      finalId = preferredId;
      isFreeSample = false;
    } else if (
      meta &&
      !isUnlocked &&
      sampleUsedCount === 0 &&
      canPlayFreeSample(preferredId)
    ) {
      finalId = preferredId;
      isFreeSample = true;
      sampleUsedCount += 1;
    } else {
      // Seamless free fallback without repeating a stop already in this book
      const fallback =
        freePool.find(
          (id) => !used.has(id) && !book.curatedStops.slice(i + 1).includes(id)
        ) ??
        freePool.find((id) => !used.has(id)) ??
        'bubble-pop';
      finalId = fallback;
      isFreeSample = false;
    }

    used.add(finalId);
    stops.push({
      gameId: finalId,
      role: roles[i].role,
      roleLabel: roles[i].roleLabel,
      isFreeSample,
    });
  }

  return {
    id: `book-${book.id}-${Date.now()}`,
    bookId: book.id,
    mood: book.mood,
    title: book.title,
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
