import React from 'react';
import { Image, View } from 'react-native';
import { STORYBOOK_ANIMALS, STORYBOOK_ASSETS } from '../assets/assetMap';

export type ZooAnimalKind =
  | 'gorilla'
  | 'giraffe'
  | 'elephant'
  | 'toucan'
  | 'monkey'
  | 'zebra'
  | 'hippo'
  | 'tiger'
  | 'panda'
  | 'frog'
  | 'lion'
  | 'flamingo'
  | 'whale'
  | 'turtle'
  | 'octopus'
  | 'clownfish'
  | 'penguin'
  | 'polarbear'
  | 'seal'
  | 'puffin'
  | 'cow'
  | 'pig'
  | 'duck'
  | 'sheep';

export function getZooAnimalBackdrop(animal: ZooAnimalKind) {
  switch (animal) {
    case 'whale':
    case 'turtle':
    case 'octopus':
    case 'clownfish':
      return STORYBOOK_ASSETS.bgAquarium;
    case 'giraffe':
    case 'elephant':
    case 'lion':
    case 'zebra':
      return STORYBOOK_ASSETS.bgSavanna;
    case 'panda':
    case 'tiger':
    case 'hippo':
    case 'flamingo':
      return STORYBOOK_ASSETS.bgSanctuary;
    case 'penguin':
    case 'polarbear':
    case 'seal':
    case 'puffin':
      return STORYBOOK_ASSETS.bgArctic;
    case 'cow':
    case 'pig':
    case 'duck':
    case 'sheep':
      return STORYBOOK_ASSETS.bgFarm;
    case 'gorilla':
    case 'monkey':
    case 'toucan':
    case 'frog':
    default:
      return STORYBOOK_ASSETS.bgClearing;
  }
}

interface ZooAnimalSvgProps {
  animal: ZooAnimalKind;
  size: number;
  /** Optional 2x2 jigsaw slice: 0=top-left, 1=top-right, 2=bottom-left, 3=bottom-right */
  quadrant?: 0 | 1 | 2 | 3;
  /** Optional NxN jigsaw slicing (2 or 3) paired with tileIndex (0 .. gridSize*gridSize - 1) */
  gridSize?: 2 | 3;
  tileIndex?: number;
  /** Faint ghost preview underneath a jigsaw tray */
  faded?: boolean;
  /** Soft wooden-tinted silhouette for Zoo Parade size pedestals */
  silhouette?: boolean;
  /** Set false for transparent character-only rendering (e.g. Zoo Parade pedestals) */
  withBackdrop?: boolean;
}

const BACKDROP_TINT: Record<ZooAnimalKind, string> = {
  gorilla: '#F6FBE9',
  giraffe: '#FFF7DF',
  elephant: '#F4FAFD',
  toucan: '#F6FBE8',
  monkey: '#FFFBF0',
  zebra: '#F6FBEE',
  hippo: '#F2FAFE',
  tiger: '#FFF9EA',
  panda: '#F6FBEE',
  frog: '#F5FBEB',
  lion: '#FFF8E4',
  flamingo: '#FFF6FA',
  whale: '#E4F9FE',
  turtle: '#E8FBF9',
  octopus: '#EDF7FF',
  clownfish: '#E7FAFF',
  penguin: '#F7F3EA',
  polarbear: '#FAF5EB',
  seal: '#F2F8FB',
  puffin: '#F9F3E8',
  cow: '#FFF9EA',
  pig: '#FFF7EC',
  duck: '#F8FBEC',
  sheep: '#FFF9EC',
};

/**
 * Warm Watercolor & Gouache Zoo Animal Portraits:
 * - Uses bundled transparent PNG illustrations from `STORYBOOK_ANIMALS` for all 24 animals
 * - Supports seamless pixel-accurate 2x2 and 3x3 jigsaw slicing over habitat-matched watercolor backdrops,
 *   faint ghost previews, Peek-a-Boo reveals, and character-only transparent rendering!
 */
export const ZooAnimalSvg: React.FC<ZooAnimalSvgProps> = React.memo(({
  animal,
  size,
  quadrant,
  gridSize,
  tileIndex,
  faded = false,
  silhouette = false,
  withBackdrop = true,
}) => {
  const pngSource = STORYBOOK_ANIMALS[animal];
  if (!pngSource) {
    return <View style={{ width: size, height: size }} />;
  }

  const sliceGrid = gridSize ?? (quadrant !== undefined ? 2 : 1);
  const sliceIdx =
    gridSize && tileIndex !== undefined
      ? tileIndex
      : quadrant !== undefined
      ? quadrant
      : 0;
  const col = sliceIdx % sliceGrid;
  const row = Math.floor(sliceIdx / sliceGrid);
  const fullSize = size * sliceGrid;
  const pad = Math.round(fullSize * 0.08);

  return (
    <View
      style={{
        width: size,
        height: size,
        overflow: 'hidden',
        opacity: silhouette ? 0.28 : faded ? 0.26 : 1,
      }}
    >
      <View
        style={{
          position: 'absolute',
          width: fullSize,
          height: fullSize,
          left: -col * size,
          top: -row * size,
          backgroundColor: withBackdrop ? BACKDROP_TINT[animal] : 'transparent',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {withBackdrop && (
          <Image
            source={getZooAnimalBackdrop(animal)}
            style={{
              position: 'absolute',
              width: fullSize,
              height: fullSize,
              opacity: 0.78,
            }}
            resizeMode="cover"
          />
        )}
        <Image
          source={pngSource}
          style={{
            width: fullSize - pad * 2,
            height: fullSize - pad * 2,
          }}
          resizeMode="contain"
        />
      </View>
    </View>
  );
});
