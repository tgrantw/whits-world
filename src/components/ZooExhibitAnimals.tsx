import React from 'react';
import { Image, ImageStyle, Platform, View } from 'react-native';
import { STORYBOOK_ANIMALS } from '../assets/assetMap';

export type ExhibitAnimalKind =
  // Primate Jungle Exhibit
  | 'monkey'
  | 'gorilla'
  | 'toucan'
  | 'frog'
  // Zoo Aquarium Exhibit
  | 'whale'
  | 'turtle'
  | 'octopus'
  | 'clownfish'
  // African Savanna Exhibit
  | 'giraffe'
  | 'elephant'
  | 'zebra'
  | 'lion'
  // Bamboo & River Sanctuary Exhibit
  | 'panda'
  | 'hippo'
  | 'tiger'
  | 'flamingo'
  // Snowy Arctic Exhibit
  | 'penguin'
  | 'polarbear'
  | 'seal'
  | 'puffin'
  // Sunny Farm Exhibit
  | 'cow'
  | 'pig'
  | 'duck'
  | 'sheep';

interface ZooExhibitAnimalSvgProps {
  animal: ExhibitAnimalKind;
  size: number;
  /** True renders the exact carved recessed silhouette shape (no circle/box!) */
  silhouette?: boolean;
  /** Optional custom dark tint for the silhouette (matches exhibit lighting) */
  silhouetteColor?: string;
  /** Golden shape-hugging highlight glow when hovered or selected */
  highlighted?: boolean;
  /** Subtle warm cream die-cut contour rim for tactile tray pieces */
  stickerRim?: boolean;
  /**
   * Wooden Montessori puzzle rendering mode:
   * - 'cutout': Deeply routed recessed walnut-wood cavity carved into a birch board
   * - 'piece': Chunky 3D laser-cut birch/oak wooden animal piece with extruded thickness & drop shadow
   * - 'seated': Placed wooden piece seated flush inside its carved wooden pocket
   */
  woodStyle?: 'cutout' | 'piece' | 'seated';
}

const SIL_SOLID = '#261C14';

/**
 * 24 full-body, unmistakably shaped storybook Zoo & Aquarium animals.
 * Uses bundled Warm Watercolor & Gouache PNGs from `STORYBOOK_ANIMALS` with
 * pixel-perfect silhouettes and Montessori wooden puzzle cutout/piece modes.
 */
export const ZooExhibitAnimalSvg: React.FC<ZooExhibitAnimalSvgProps> = React.memo(({
  animal,
  size,
  silhouette = false,
  highlighted = false,
  stickerRim = false,
  woodStyle,
}) => {
  const pngSource = STORYBOOK_ANIMALS[animal];
  if (!pngSource) {
    return <View style={{ width: size, height: size }} />;
  }

  // IMPORTANT: On react-native-web, passing `filter` on `<Image>` applies it to BOTH
  // the outer container div AND the inner background div (squaring opacity!).
  // Applying `filter` ONLY on single `<View>` wrappers keeps silhouettes & wood edges crisp.
  if (Platform.OS === 'web') {
    if (woodStyle === 'cutout') {
      // Routed walnut wooden cavity carved directly into the birch puzzle board:
      // Dark mahogany cast shadow along the top rim + sunlit pale birch edge along the bottom lip!
      return (
        <View
          style={
            {
              width: size,
              height: size,
              alignItems: 'center',
              justifyContent: 'center',
              filter: highlighted
                ? 'drop-shadow(0px 0px 6px rgba(255, 224, 92, 1)) drop-shadow(0px 0px 15px rgba(255, 198, 52, 0.94)) drop-shadow(0px -2px 1px rgba(64, 34, 10, 0.65))'
                : 'drop-shadow(0px 2px 0px rgba(255, 244, 214, 0.92)) drop-shadow(0px -2.5px 1px rgba(62, 32, 9, 0.78)) drop-shadow(0px 0px 1.2px rgba(78, 44, 16, 0.68))',
            } as unknown as ImageStyle
          }
        >
          <View
            style={
              {
                width: size,
                height: size,
                opacity: highlighted ? 0.9 : 0.84,
                // Calibrated warm roasted-walnut recessed wood tint (#7A4B22)
                filter:
                  'brightness(0) saturate(100%) invert(29%) sepia(42%) saturate(780%) hue-rotate(347deg) brightness(86%) contrast(95%)',
              } as unknown as ImageStyle
            }
          >
            <Image
              source={pngSource}
              style={{ width: size, height: size }}
              resizeMode="contain"
            />
          </View>
        </View>
      );
    }

    if (woodStyle === 'piece') {
      // Chunky 3D laser-cut wooden puzzle piece:
      // Inner warm cream-birch bevel contour + outer thick extruded oak edge & tabletop drop shadow!
      const outerFilter = highlighted
        ? 'drop-shadow(0px 1px 0px #5A3415) drop-shadow(0px 3.5px 0px #C88945) drop-shadow(0px 5.5px 0px #6B401A) drop-shadow(0px 0px 12px rgba(255, 224, 92, 0.98))'
        : 'drop-shadow(0px 1px 0px #5A3415) drop-shadow(0px 3.5px 0px #B97C3E) drop-shadow(0px 5.5px 0px #6A3E19) drop-shadow(0px 9px 7px rgba(52, 29, 10, 0.36))';

      return (
        <View
          style={
            {
              width: size,
              height: size,
              alignItems: 'center',
              justifyContent: 'center',
              filter: outerFilter,
            } as unknown as ImageStyle
          }
        >
          <View
            style={
              {
                width: size,
                height: size,
                alignItems: 'center',
                justifyContent: 'center',
                filter:
                  'drop-shadow(1.8px 0px 0px #F8E2B8) drop-shadow(-1.8px 0px 0px #F8E2B8) drop-shadow(0px -1.8px 0px #F8E2B8) drop-shadow(0px 1.8px 0px #F8E2B8)',
              } as unknown as ImageStyle
            }
          >
            <Image
              source={pngSource}
              style={{ width: size, height: size }}
              resizeMode="contain"
            />
          </View>
        </View>
      );
    }

    if (woodStyle === 'seated') {
      // Wooden piece seated cleanly & flush inside its carved cavity (recessed seam, no tall floating shadow)
      return (
        <View
          style={
            {
              width: size,
              height: size,
              alignItems: 'center',
              justifyContent: 'center',
              filter:
                'drop-shadow(0px 0px 1.2px #4A2B12) drop-shadow(0px 1.6px 0px rgba(74, 43, 18, 0.62)) drop-shadow(0px -1px 0px rgba(74, 43, 18, 0.45))',
            } as unknown as ImageStyle
          }
        >
          <View
            style={
              {
                width: size,
                height: size,
                alignItems: 'center',
                justifyContent: 'center',
                filter:
                  'drop-shadow(1.5px 0px 0px #F5DDB0) drop-shadow(-1.5px 0px 0px #F5DDB0) drop-shadow(0px -1.5px 0px #F5DDB0) drop-shadow(0px 1.5px 0px #F5DDB0)',
              } as unknown as ImageStyle
            }
          >
            <Image
              source={pngSource}
              style={{ width: size, height: size }}
              resizeMode="contain"
            />
          </View>
        </View>
      );
    }

    if (silhouette) {
      return (
        <View
          style={
            {
              width: size,
              height: size,
              alignItems: 'center',
              justifyContent: 'center',
              filter: highlighted
                ? 'drop-shadow(0px 0px 5px rgba(255, 224, 96, 1)) drop-shadow(0px 0px 14px rgba(255, 210, 64, 0.96))'
                : 'drop-shadow(0px 0px 4px rgba(255, 250, 232, 1)) drop-shadow(0px 0px 10px rgba(255, 245, 204, 0.94))',
            } as unknown as ImageStyle
          }
        >
          <View
            style={
              {
                width: size,
                height: size,
                opacity: highlighted ? 0.44 : 0.36,
                filter: 'brightness(0) saturate(0)',
              } as unknown as ImageStyle
            }
          >
            <Image
              source={pngSource}
              style={{ width: size, height: size }}
              resizeMode="contain"
            />
          </View>
        </View>
      );
    }

    const outerShadow = highlighted
      ? 'drop-shadow(0px 0px 9px rgba(255, 222, 92, 0.95))'
      : stickerRim
      ? 'drop-shadow(0px 5px 6px rgba(74, 53, 37, 0.28))'
      : undefined;

    return (
      <View
        style={
          {
            width: size,
            height: size,
            alignItems: 'center',
            justifyContent: 'center',
            ...(outerShadow ? { filter: outerShadow } : null),
          } as unknown as ImageStyle
        }
      >
        <Image
          source={pngSource}
          style={{ width: size, height: size }}
          resizeMode="contain"
        />
      </View>
    );
  }

  const isSil = silhouette || woodStyle === 'cutout';
  return (
    <View
      style={{
        width: size,
        height: size,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Image
        source={pngSource}
        style={{
          width: size,
          height: size,
          opacity: isSil ? (woodStyle === 'cutout' ? 0.78 : highlighted ? 0.44 : 0.34) : 1,
          tintColor: isSil ? (woodStyle === 'cutout' ? '#7A4B22' : SIL_SOLID) : undefined,
        }}
        resizeMode="contain"
      />
    </View>
  );
});
