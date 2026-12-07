import { ImageSourcePropType } from 'react-native';
import type { GameId } from '../theme';

/**
 * Centralized static asset registry for Whit's World storybook illustrations.
 * Bundled locally via static `require()` calls (100% offline & App Store ready).
 *
 * Complete Warm Watercolor & Gouache Illustration Set:
 * - 7 Backdrops: bg-home.jpg, bg-clearing.jpg, bg-aquarium.jpg, bg-savanna.jpg,
 *                bg-sanctuary.jpg, bg-arctic.jpg, bg-farm.jpg
 * - Mascot Frames: whit-idle.png, whit-blink.png, whit-cheer.png, etc.
 * - Props: jungle-ball.png
 * - All 24 Animals: monkey, toucan, gorilla, frog, lion, elephant, giraffe,
 *                   panda, zebra, hippo, tiger, flamingo, whale, octopus,
 *                   turtle, clownfish, penguin, polarbear, seal, puffin,
 *                   cow, pig, duck, sheep
 * - All 20 Main-Menu Game Icons: game-icon-<gameId>.jpg
 */

export const STORYBOOK_ASSETS = {
  whitIdle: require('../../assets/images/whit-idle.png') as ImageSourcePropType,
  whitBlink: require('../../assets/images/whit-blink.png') as ImageSourcePropType,
  whitCheer: require('../../assets/images/whit-cheer.png') as ImageSourcePropType,
  whitClap: require('../../assets/images/whit-clap.png') as ImageSourcePropType,
  whitDance: require('../../assets/images/whit-dance.png') as ImageSourcePropType,
  whitStep: require('../../assets/images/whit-step.png') as ImageSourcePropType,
  whitTrot: require('../../assets/images/whit-trot.png') as ImageSourcePropType,
  jungleBall: require('../../assets/images/jungle-ball.png') as ImageSourcePropType,
  bgHome: require('../../assets/images/bg-home.jpg') as ImageSourcePropType,
  bgClearing: require('../../assets/images/bg-clearing.jpg') as ImageSourcePropType,
  bgAquarium: require('../../assets/images/bg-aquarium.jpg') as ImageSourcePropType,
  bgSavanna: require('../../assets/images/bg-savanna.jpg') as ImageSourcePropType,
  bgSanctuary: require('../../assets/images/bg-sanctuary.jpg') as ImageSourcePropType,
  bgArctic: require('../../assets/images/bg-arctic.jpg') as ImageSourcePropType,
  bgFarm: require('../../assets/images/bg-farm.jpg') as ImageSourcePropType,
  bgAdventureMap: require('../../assets/images/bg-adventure-map.jpg') as ImageSourcePropType,
  bgToyboxNook: require('../../assets/images/bg-toybox-nook.jpg') as ImageSourcePropType,
  storybookCover: require('../../assets/images/storybook-cover.jpg') as ImageSourcePropType,
  iconPlayWhit: require('../../assets/images/icon-play-whit.jpg') as ImageSourcePropType,
  iconToybox: require('../../assets/images/icon-toybox.jpg') as ImageSourcePropType,
  peekabooBush: require('../../assets/images/peekaboo-bush-card.jpg') as ImageSourcePropType,
};

export const STORYBOOK_ANIMALS: Partial<Record<string, ImageSourcePropType>> = {
  monkey: require('../../assets/images/monkey.png') as ImageSourcePropType,
  toucan: require('../../assets/images/toucan.png') as ImageSourcePropType,
  gorilla: require('../../assets/images/whit-idle.png') as ImageSourcePropType,
  frog: require('../../assets/images/frog.png') as ImageSourcePropType,
  lion: require('../../assets/images/lion.png') as ImageSourcePropType,
  elephant: require('../../assets/images/elephant.png') as ImageSourcePropType,
  giraffe: require('../../assets/images/giraffe.png') as ImageSourcePropType,
  panda: require('../../assets/images/panda.png') as ImageSourcePropType,
  zebra: require('../../assets/images/zebra.png') as ImageSourcePropType,
  hippo: require('../../assets/images/hippo.png') as ImageSourcePropType,
  tiger: require('../../assets/images/tiger.png') as ImageSourcePropType,
  flamingo: require('../../assets/images/flamingo.png') as ImageSourcePropType,
  whale: require('../../assets/images/whale.png') as ImageSourcePropType,
  octopus: require('../../assets/images/octopus.png') as ImageSourcePropType,
  turtle: require('../../assets/images/turtle.png') as ImageSourcePropType,
  clownfish: require('../../assets/images/clownfish.png') as ImageSourcePropType,
  // Snowy Arctic
  penguin: require('../../assets/images/penguin.png') as ImageSourcePropType,
  polarbear: require('../../assets/images/polarbear.png') as ImageSourcePropType,
  seal: require('../../assets/images/seal.png') as ImageSourcePropType,
  puffin: require('../../assets/images/puffin.png') as ImageSourcePropType,
  // Sunny Farm
  cow: require('../../assets/images/cow.png') as ImageSourcePropType,
  pig: require('../../assets/images/pig.png') as ImageSourcePropType,
  duck: require('../../assets/images/duck.png') as ImageSourcePropType,
  sheep: require('../../assets/images/sheep.png') as ImageSourcePropType,
};

export const STORYBOOK_COLORING_PAGES: Record<string, ImageSourcePropType> = {
  lion: require('../../assets/images/coloring-lion.png') as ImageSourcePropType,
  elephant: require('../../assets/images/coloring-elephant.png') as ImageSourcePropType,
  whale: require('../../assets/images/coloring-whale.png') as ImageSourcePropType,
  penguin: require('../../assets/images/coloring-penguin.png') as ImageSourcePropType,
  giraffe: require('../../assets/images/coloring-giraffe.png') as ImageSourcePropType,
  gorilla: require('../../assets/images/coloring-gorilla.png') as ImageSourcePropType,
  monkey: require('../../assets/images/coloring-monkey.png') as ImageSourcePropType,
  frog: require('../../assets/images/coloring-frog.png') as ImageSourcePropType,
  panda: require('../../assets/images/coloring-panda.png') as ImageSourcePropType,
  turtle: require('../../assets/images/coloring-turtle.png') as ImageSourcePropType,
};

export const STORYBOOK_GAME_ICONS: Record<GameId, ImageSourcePropType> = {
  'zoo-coloring': require('../../assets/images/game-icon-zoo-coloring.jpg') as ImageSourcePropType,
  'zoo-playground': require('../../assets/images/game-icon-zoo-playground.jpg') as ImageSourcePropType,
  'zoo-band': require('../../assets/images/game-icon-zoo-band.jpg') as ImageSourcePropType,
  'trace-trail': require('../../assets/images/game-icon-trace-trail.jpg') as ImageSourcePropType,
  'shape-sorter': require('../../assets/images/game-icon-shape-sorter.jpg') as ImageSourcePropType,
  'color-match': require('../../assets/images/game-icon-color-match.jpg') as ImageSourcePropType,
  'jungle-music': require('../../assets/images/game-icon-jungle-music.jpg') as ImageSourcePropType,
  'color-line-match': require('../../assets/images/game-icon-color-line-match.jpg') as ImageSourcePropType,
  'bubble-pop': require('../../assets/images/game-icon-bubble-pop.jpg') as ImageSourcePropType,
  'ball-pass': require('../../assets/images/game-icon-ball-pass.jpg') as ImageSourcePropType,
  'number-count': require('../../assets/images/game-icon-number-count.jpg') as ImageSourcePropType,
  'letter-safari': require('../../assets/images/game-icon-letter-safari.jpg') as ImageSourcePropType,
  'jungle-picnic': require('../../assets/images/game-icon-jungle-picnic.jpg') as ImageSourcePropType,
  'jungle-jigsaw': require('../../assets/images/game-icon-jungle-jigsaw.jpg') as ImageSourcePropType,
  'animal-peekaboo': require('../../assets/images/game-icon-animal-peekaboo.jpg') as ImageSourcePropType,
  'number-line-match': require('../../assets/images/game-icon-number-line-match.jpg') as ImageSourcePropType,
  'letter-line-match': require('../../assets/images/game-icon-letter-line-match.jpg') as ImageSourcePropType,
  'baby-match': require('../../assets/images/game-icon-baby-match.jpg') as ImageSourcePropType,
  'size-sorter': require('../../assets/images/game-icon-size-sorter.jpg') as ImageSourcePropType,
  'arctic-catch': require('../../assets/images/game-icon-arctic-catch.jpg') as ImageSourcePropType,
  'shape-safari': require('../../assets/images/game-icon-shape-safari.jpg') as ImageSourcePropType,
};
