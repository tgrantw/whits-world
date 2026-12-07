import React from 'react';
import Svg, { Circle, Ellipse, G, Line, Path, Polygon, Rect, Text as SvgText } from 'react-native-svg';
import { Difficulty } from '../theme';

const INK = '#4A3525';

export type GeometricShapeId =
  | 'circle'
  | 'square'
  | 'triangle'
  | 'rectangle'
  | 'star'
  | 'heart'
  | 'oval'
  | 'diamond'
  | 'crescent'
  | 'pentagon'
  | 'hexagon'
  | 'octagon';

export interface ShapePalette {
  fill: string;
  lightBg: string;
  border: string;
}

export const BLOCK_PALETTES: ShapePalette[] = [
  { fill: '#E8534A', lightBg: '#FFE3E0', border: '#A82E26' }, // Berry Red
  { fill: '#2B8BE6', lightBg: '#D8EEFF', border: '#175EA3' }, // Sky Blue
  { fill: '#F6C730', lightBg: '#FFF6CC', border: '#B3850C' }, // Sun Gold
  { fill: '#35A853', lightBg: '#D9F6DE', border: '#1E7033' }, // Jungle Green
  { fill: '#F07F2E', lightBg: '#FFE8D4', border: '#AE4F12' }, // Papaya Orange
  { fill: '#8E5CD6', lightBg: '#EDE0FF', border: '#5A3296' }, // Grape Purple
  { fill: '#EC5E9B', lightBg: '#FFE0EE', border: '#AD3168' }, // Hibiscus Pink
  { fill: '#28A6A8', lightBg: '#D6F5F5', border: '#176E70' }, // Lagoon Teal
];

export interface ShapeDef {
  id: GeometricShapeId;
  name: string;
  clue: string;
  realThing: string;
  tier: Difficulty;
  defaultPaletteIdx: number;
  noteFreq: number;
  stickerAnimal: string;
  /** Polygon vertices (0..100 viewBox) for interactive corner/side counting */
  corners?: readonly [number, number][];
}

export const SHAPE_POOL: ShapeDef[] = [
  {
    id: 'circle',
    name: 'Circle',
    clue: 'Round like a clock!',
    realThing: 'Wall Clock',
    tier: 1,
    defaultPaletteIdx: 0,
    noteFreq: 261.63,
    stickerAnimal: 'lion',
  },
  {
    id: 'square',
    name: 'Square',
    clue: '4 equal sides!',
    realThing: 'Gift Box',
    tier: 1,
    defaultPaletteIdx: 3,
    noteFreq: 293.66,
    stickerAnimal: 'panda',
    corners: [
      [18, 18],
      [82, 18],
      [82, 82],
      [18, 82],
    ],
  },
  {
    id: 'triangle',
    name: 'Triangle',
    clue: '3 pointy sides!',
    realThing: 'Pizza Slice',
    tier: 1,
    defaultPaletteIdx: 1,
    noteFreq: 329.63,
    stickerAnimal: 'giraffe',
    corners: [
      [50, 14],
      [86, 82],
      [14, 82],
    ],
  },
  {
    id: 'rectangle',
    name: 'Rectangle',
    clue: '2 long, 2 short!',
    realThing: 'Letter Envelope',
    tier: 1,
    defaultPaletteIdx: 4,
    noteFreq: 349.23,
    stickerAnimal: 'elephant',
    corners: [
      [10, 26],
      [90, 26],
      [90, 74],
      [10, 74],
    ],
  },
  {
    id: 'star',
    name: 'Star',
    clue: '5 shiny points!',
    realThing: 'Starfish',
    tier: 1,
    defaultPaletteIdx: 2,
    noteFreq: 392.0,
    stickerAnimal: 'monkey',
    corners: [
      [50, 10],
      [89, 38],
      [74, 84],
      [26, 84],
      [11, 38],
    ],
  },
  {
    id: 'heart',
    name: 'Heart',
    clue: 'Full of love!',
    realThing: 'Heart Cookie',
    tier: 1,
    defaultPaletteIdx: 6,
    noteFreq: 440.0,
    stickerAnimal: 'pig',
  },
  {
    id: 'oval',
    name: 'Oval',
    clue: 'Stretched like an egg!',
    realThing: 'Spotted Egg',
    tier: 2,
    defaultPaletteIdx: 7,
    noteFreq: 493.88,
    stickerAnimal: 'penguin',
  },
  {
    id: 'diamond',
    name: 'Diamond',
    clue: 'Flies like a kite!',
    realThing: 'Flying Kite',
    tier: 2,
    defaultPaletteIdx: 5,
    noteFreq: 523.25,
    stickerAnimal: 'toucan',
    corners: [
      [50, 10],
      [80, 50],
      [50, 90],
      [20, 50],
    ],
  },
  {
    id: 'crescent',
    name: 'Crescent',
    clue: 'Shaped like the moon!',
    realThing: 'Night Moon',
    tier: 2,
    defaultPaletteIdx: 2,
    noteFreq: 587.33,
    stickerAnimal: 'whale',
  },
  {
    id: 'pentagon',
    name: 'Pentagon',
    clue: '5 sides like a birdhouse!',
    realThing: 'Birdhouse',
    tier: 3,
    defaultPaletteIdx: 3,
    noteFreq: 659.25,
    stickerAnimal: 'hippo',
    corners: [
      [50, 12],
      [86, 39],
      [72, 83],
      [28, 83],
      [14, 39],
    ],
  },
  {
    id: 'hexagon',
    name: 'Hexagon',
    clue: '6 sides like honeycomb!',
    realThing: 'Honeycomb',
    tier: 3,
    defaultPaletteIdx: 4,
    noteFreq: 698.46,
    stickerAnimal: 'frog',
    corners: [
      [50, 11],
      [84, 30.5],
      [84, 69.5],
      [50, 89],
      [16, 69.5],
      [16, 30.5],
    ],
  },
  {
    id: 'octagon',
    name: 'Octagon',
    clue: '8 sides like a stop sign!',
    realThing: 'Stop Sign',
    tier: 3,
    defaultPaletteIdx: 0,
    noteFreq: 783.99,
    stickerAnimal: 'turtle',
    corners: [
      [34, 12],
      [66, 12],
      [88, 34],
      [88, 66],
      [66, 88],
      [34, 88],
      [12, 66],
      [12, 34],
    ],
  },
];

/**
 * Crisp zero-gradient painted wooden geometric shape SVG (100% iPad Safari / RNW safe).
 * Supports smiling wooden block style, dashed prompt outline, happy wink, orientation
 * rotation, and interactive corner-by-corner counting highlights!
 */
export const GeometricShapeSvg: React.FC<{
  shapeId: GeometricShapeId;
  size: number;
  fill: string;
  outlineOnly?: boolean;
  dashed?: boolean;
  showFace?: boolean;
  wink?: boolean;
  rotateDeg?: number;
  corners?: readonly [number, number][];
  /** Number of corners currently lit during interactive Count Corners sequence (0 = idle, >0 = counting!) */
  litCorners?: number;
  /** Highlight rim on curved shapes (Circle/Oval/Heart/Crescent) when tracing their outline */
  glowRim?: boolean;
}> = React.memo(
  ({
    shapeId,
    size,
    fill,
    outlineOnly = false,
    dashed = false,
    showFace = true,
    wink = false,
    rotateDeg = 0,
    corners,
    litCorners = 0,
    glowRim = false,
  }) => {
    const actualFill = outlineOnly ? 'rgba(255, 250, 236, 0.72)' : fill;
    const strokeCol = glowRim ? '#E69A12' : outlineOnly ? '#7A542E' : INK;
    const strokeW = glowRim ? 6.2 : outlineOnly ? 4.4 : 4.2;
    const dash = dashed ? '6 5' : undefined;

    const renderBody = () => {
      switch (shapeId) {
        case 'circle':
          return (
            <Circle
              cx="50"
              cy="50"
              r="36"
              fill={actualFill}
              stroke={strokeCol}
              strokeWidth={strokeW}
              strokeDasharray={dash}
            />
          );
        case 'square':
          return (
            <Rect
              x="18"
              y="18"
              width="64"
              height="64"
              rx="6"
              fill={actualFill}
              stroke={strokeCol}
              strokeWidth={strokeW}
              strokeDasharray={dash}
            />
          );
        case 'triangle':
          return (
            <Polygon
              points="50,14 86,82 14,82"
              fill={actualFill}
              stroke={strokeCol}
              strokeWidth={strokeW}
              strokeLinejoin="round"
              strokeDasharray={dash}
            />
          );
        case 'rectangle':
          return (
            <Rect
              x="10"
              y="26"
              width="80"
              height="48"
              rx="6"
              fill={actualFill}
              stroke={strokeCol}
              strokeWidth={strokeW}
              strokeDasharray={dash}
            />
          );
        case 'star':
          return (
            <Polygon
              points="50,10 61,36 89,38 67,56 74,84 50,68 26,84 33,56 11,38 39,36"
              fill={actualFill}
              stroke={strokeCol}
              strokeWidth={strokeW}
              strokeLinejoin="round"
              strokeDasharray={dash}
            />
          );
        case 'heart':
          return (
            <Path
              d="M 50 84 C 45 79 14 58 14 35 C 14 21 25 13 36 13 C 43 13 48 17 50 22 C 52 17 57 13 64 13 C 75 13 86 21 86 35 C 86 58 55 79 50 84 Z"
              fill={actualFill}
              stroke={strokeCol}
              strokeWidth={strokeW}
              strokeLinejoin="round"
              strokeDasharray={dash}
            />
          );
        case 'oval':
          return (
            <Ellipse
              cx="50"
              cy="50"
              rx="26"
              ry="39"
              fill={actualFill}
              stroke={strokeCol}
              strokeWidth={strokeW}
              strokeDasharray={dash}
            />
          );
        case 'diamond':
          return (
            <Polygon
              points="50,10 80,50 50,90 20,50"
              fill={actualFill}
              stroke={strokeCol}
              strokeWidth={strokeW}
              strokeLinejoin="round"
              strokeDasharray={dash}
            />
          );
        case 'crescent':
          return (
            <Path
              d="M 65 14 C 39 14 20 31 20 52 C 20 74 39 88 64 86 C 72 85 78 82 82 77 C 60 80 43 66 43 49 C 43 33 52 21 65 14 Z"
              fill={actualFill}
              stroke={strokeCol}
              strokeWidth={strokeW}
              strokeLinejoin="round"
              strokeDasharray={dash}
            />
          );
        case 'pentagon':
          return (
            <Polygon
              points="50,12 86,39 72,83 28,83 14,39"
              fill={actualFill}
              stroke={strokeCol}
              strokeWidth={strokeW}
              strokeLinejoin="round"
              strokeDasharray={dash}
            />
          );
        case 'hexagon':
          return (
            <Polygon
              points="50,11 84,30.5 84,69.5 50,89 16,69.5 16,30.5"
              fill={actualFill}
              stroke={strokeCol}
              strokeWidth={strokeW}
              strokeLinejoin="round"
              strokeDasharray={dash}
            />
          );
        case 'octagon':
          return (
            <Polygon
              points="34,12 66,12 88,34 88,66 66,88 34,88 12,66 12,34"
              fill={actualFill}
              stroke={strokeCol}
              strokeWidth={strokeW}
              strokeLinejoin="round"
              strokeDasharray={dash}
            />
          );
      }
    };

    const faceOffset =
      shapeId === 'triangle'
        ? { x: 0, y: 12 }
        : shapeId === 'star'
        ? { x: 0, y: 3 }
        : shapeId === 'pentagon'
        ? { x: 0, y: 4 }
        : shapeId === 'heart'
        ? { x: 0, y: -3 }
        : { x: 0, y: 0 };

    const isPolygonEdges =
      Boolean(corners) && shapeId !== 'star' && litCorners > 1;

    return (
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <G transform={rotateDeg ? `rotate(${rotateDeg} 50 50)` : undefined}>
          {renderBody()}

          {/* Glowing traced polygon edges during interactive Count Corners */}
          {isPolygonEdges &&
            corners &&
            corners.map(([x1, y1], idx) => {
              const nextIdx = (idx + 1) % corners.length;
              const edgeLit =
                idx + 1 < litCorners ||
                (litCorners >= corners.length && idx === corners.length - 1);
              if (!edgeLit) return null;
              const [x2, y2] = corners[nextIdx];
              return (
                <Line
                  key={`edge-${idx}`}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke="#FFE266"
                  strokeWidth="5.2"
                  strokeLinecap="round"
                />
              );
            })}

          {/* Subtle glossy wooden toy shine */}
          {!outlineOnly && shapeId !== 'crescent' && (
            <Ellipse
              cx={shapeId === 'rectangle' ? 30 : 38}
              cy={shapeId === 'triangle' ? 44 : 32}
              rx={shapeId === 'oval' ? 4.5 : 7}
              ry={shapeId === 'rectangle' ? 3.5 : 4.5}
              fill="rgba(255,255,255,0.34)"
            />
          )}

          {/* Friendly storybook face */}
          {!outlineOnly && showFace && (
            shapeId === 'crescent' ? (
              <G>
                <Circle cx="27.5" cy="48.5" r="2.6" fill={INK} />
                {wink ? (
                  <Path
                    d="M 34 48.5 Q 36.5 45.8 39 48.5"
                    fill="none"
                    stroke={INK}
                    strokeWidth="2.4"
                    strokeLinecap="round"
                  />
                ) : (
                  <>
                    <Circle cx="36.5" cy="48.5" r="2.6" fill={INK} />
                    <Circle cx="35.8" cy="47.5" r="0.9" fill="#FFFFFF" />
                  </>
                )}
                <Circle cx="26.8" cy="47.5" r="0.9" fill="#FFFFFF" />
                <Path
                  d="M 28.5 55 Q 32 59.5 36.5 55"
                  fill="none"
                  stroke={INK}
                  strokeWidth="2.6"
                  strokeLinecap="round"
                />
              </G>
            ) : (
              <G transform={`translate(${faceOffset.x}, ${faceOffset.y})`}>
                {wink ? (
                  <>
                    <Path
                      d="M 38 46.5 Q 41.5 42.5 45 46.5"
                      fill="none"
                      stroke={INK}
                      strokeWidth="3.2"
                      strokeLinecap="round"
                    />
                    <Path
                      d="M 55 46.5 Q 58.5 42.5 62 46.5"
                      fill="none"
                      stroke={INK}
                      strokeWidth="3.2"
                      strokeLinecap="round"
                    />
                  </>
                ) : (
                  <>
                    <Circle cx="41.5" cy="46.5" r="3.2" fill={INK} />
                    <Circle cx="58.5" cy="46.5" r="3.2" fill={INK} />
                    <Circle cx="40.5" cy="45.3" r="1.1" fill="#FFFFFF" />
                    <Circle cx="57.5" cy="45.3" r="1.1" fill="#FFFFFF" />
                  </>
                )}
                <Ellipse cx="35.5" cy="52" rx="3.4" ry="2" fill="rgba(255,255,255,0.38)" />
                <Ellipse cx="64.5" cy="52" rx="3.4" ry="2" fill="rgba(255,255,255,0.38)" />
                <Path
                  d={wink ? 'M 41.5 53.5 Q 50 63.5 58.5 53.5' : 'M 43 54.5 Q 50 61.5 57 54.5'}
                  fill="none"
                  stroke={INK}
                  strokeWidth="3.1"
                  strokeLinecap="round"
                />
              </G>
            )
          )}

          {/* Countable golden corner dots (lights up sequentially when counting!) */}
          {corners &&
            corners.map(([cx, cy], i) => {
              const isCounting = litCorners > 0;
              const isLit = isCounting && i < litCorners;
              const isNewest = isCounting && i === litCorners - 1;
              return (
                <G key={i}>
                  {isNewest && (
                    <Circle
                      cx={cx}
                      cy={cy}
                      r="9.2"
                      fill="rgba(255, 224, 96, 0.55)"
                    />
                  )}
                  <Circle
                    cx={cx}
                    cy={cy}
                    r={isNewest ? 6.8 : isLit ? 5.8 : 4.4}
                    fill={
                      isCounting
                        ? isLit
                          ? '#FFDC4D'
                          : '#FFF8E2'
                        : '#FFE478'
                    }
                    stroke={INK}
                    strokeWidth={isLit ? 2.5 : 2}
                  />
                  {isLit && (
                    <SvgText
                      x={cx}
                      y={cy + 2.6}
                      fontSize="7.4"
                      fontWeight="900"
                      fill={INK}
                      textAnchor="middle"
                    >
                      {i + 1}
                    </SvgText>
                  )}
                </G>
              );
            })}
        </G>
      </Svg>
    );
  }
);

/**
 * 12 Adorable Real-World Objects shaped like each geometric shape for "Shape Hunt!"
 * and Shape Board real-life pairing. When `showOutlineReveal` is true, draws a bright
 * golden geometric outline directly over the object so toddlers see the exact geometry!
 */
export const RealWorldShapeSvg: React.FC<{
  shapeId: GeometricShapeId;
  size: number;
  showOutlineReveal?: boolean;
}> = React.memo(({ shapeId, size, showOutlineReveal = false }) => {
  const renderObject = () => {
    switch (shapeId) {
      case 'circle':
        // Friendly Sunlit Wooden Wall Clock
        return (
          <G>
            <Circle cx="50" cy="50" r="37" fill="#E3974A" stroke={INK} strokeWidth="3.8" />
            <Circle cx="50" cy="50" r="30" fill="#FFFDF4" stroke={INK} strokeWidth="2.8" />
            <Circle cx="50" cy="25" r="2.6" fill="#D9534F" />
            <Circle cx="75" cy="50" r="2.6" fill="#2B8BE6" />
            <Circle cx="50" cy="75" r="2.6" fill="#35A853" />
            <Circle cx="25" cy="50" r="2.6" fill="#F07F2E" />
            <Line x1="50" y1="50" x2="50" y2="32" stroke={INK} strokeWidth="3.8" strokeLinecap="round" />
            <Line x1="50" y1="50" x2="65" y2="50" stroke="#D9534F" strokeWidth="3.4" strokeLinecap="round" />
            <Circle cx="50" cy="50" r="4.2" fill="#F6C730" stroke={INK} strokeWidth="2.2" />
          </G>
        );
      case 'square':
        // Cheerful Wrapped Square Gift Box
        return (
          <G>
            <Rect x="18" y="22" width="64" height="62" rx="6" fill="#46B868" stroke={INK} strokeWidth="3.8" />
            <Rect x="43" y="22" width="14" height="62" fill="#F8D24A" stroke={INK} strokeWidth="2.4" />
            <Rect x="18" y="45" width="64" height="14" fill="#F8D24A" stroke={INK} strokeWidth="2.4" />
            <Ellipse cx="41" cy="18" rx="10" ry="6" fill="#F8D24A" stroke={INK} strokeWidth="2.8" transform="rotate(-18 41 18)" />
            <Ellipse cx="59" cy="18" rx="10" ry="6" fill="#F8D24A" stroke={INK} strokeWidth="2.8" transform="rotate(18 59 18)" />
            <Circle cx="50" cy="21" r="4.5" fill="#E8534A" stroke={INK} strokeWidth="2.2" />
          </G>
        );
      case 'triangle':
        // Cheesy Pepperoni Pizza Slice
        return (
          <G>
            <Polygon points="50,14 86,82 14,82" fill="#F7C948" stroke={INK} strokeWidth="3.8" strokeLinejoin="round" />
            <Path d="M 14 74 Q 50 84 86 74 L 86 82 L 14 82 Z" fill="#D98B42" stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
            <Circle cx="50" cy="40" r="6.2" fill="#E0483E" stroke={INK} strokeWidth="2.2" />
            <Circle cx="37" cy="61" r="6" fill="#E0483E" stroke={INK} strokeWidth="2.2" />
            <Circle cx="61" cy="60" r="6" fill="#E0483E" stroke={INK} strokeWidth="2.2" />
            <Circle cx="49" cy="67" r="3" fill="#489A4B" />
            <Circle cx="56" cy="48" r="2.8" fill="#489A4B" />
          </G>
        );
      case 'rectangle':
        // Storybook Mail Envelope with Heart Seal
        return (
          <G>
            <Rect x="10" y="25" width="80" height="50" rx="6" fill="#FFF7DF" stroke={INK} strokeWidth="3.8" />
            <Path d="M 12 28 L 50 56 L 88 28" fill="#F5DFB0" stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
            <Line x1="13" y1="73" x2="38" y2="51" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
            <Line x1="87" y1="73" x2="62" y2="51" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
            <Rect x="72" y="31" width="12" height="10" rx="2" fill="#4DAAD8" stroke={INK} strokeWidth="1.8" />
            <Circle cx="50" cy="54" r="8.5" fill="#E8534A" stroke={INK} strokeWidth="2.4" />
            <Circle cx="50" cy="54" r="3.2" fill="#FFD6D4" />
          </G>
        );
      case 'star':
        // Happy Coral-Gold Ocean Starfish
        return (
          <G>
            <Polygon
              points="50,10 61,36 89,38 67,56 74,84 50,68 26,84 33,56 11,38 39,36"
              fill="#F58D44"
              stroke={INK}
              strokeWidth="3.8"
              strokeLinejoin="round"
            />
            <Circle cx="50" cy="24" r="2.6" fill="#FFE0A3" />
            <Circle cx="73" cy="42" r="2.6" fill="#FFE0A3" />
            <Circle cx="27" cy="42" r="2.6" fill="#FFE0A3" />
            <Circle cx="65" cy="70" r="2.6" fill="#FFE0A3" />
            <Circle cx="35" cy="70" r="2.6" fill="#FFE0A3" />
            <Circle cx="44" cy="47" r="2.8" fill={INK} />
            <Circle cx="56" cy="47" r="2.8" fill={INK} />
            <Path d="M 45 54 Q 50 59 55 54" fill="none" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
          </G>
        );
      case 'heart':
        // Frosted Sprinkle Heart Cookie
        return (
          <G>
            <Path
              d="M 50 84 C 45 79 14 58 14 35 C 14 21 25 13 36 13 C 43 13 48 17 50 22 C 52 17 57 13 64 13 C 75 13 86 21 86 35 C 86 58 55 79 50 84 Z"
              fill="#D99B58"
              stroke={INK}
              strokeWidth="3.8"
              strokeLinejoin="round"
            />
            <Path
              d="M 50 77 C 46 73 20 55 20 36 C 20 25 28 19 36.5 19 C 42.5 19 47.5 22.5 50 27 C 52.5 22.5 57.5 19 63.5 19 C 72 19 80 25 80 36 C 80 55 54 73 50 77 Z"
              fill="#FF7BB0"
            />
            <Rect x="32" y="31" width="7" height="3" rx="1.5" fill="#FFF7A8" transform="rotate(-25 35 32)" />
            <Rect x="58" y="30" width="7" height="3" rx="1.5" fill="#7BE3F6" transform="rotate(20 61 31)" />
            <Rect x="45" y="45" width="7" height="3" rx="1.5" fill="#FFFFFF" transform="rotate(15 48 46)" />
            <Rect x="35" y="52" width="7" height="3" rx="1.5" fill="#9AF098" transform="rotate(30 38 53)" />
            <Rect x="56" y="50" width="7" height="3" rx="1.5" fill="#FFF7A8" transform="rotate(-20 59 51)" />
            <Rect x="47" y="61" width="6" height="3" rx="1.5" fill="#7BE3F6" transform="rotate(-12 50 62)" />
          </G>
        );
      case 'oval':
        // Colorful Spotted Storybook Egg
        return (
          <G>
            <Ellipse cx="50" cy="50" rx="26" ry="39" fill="#7FD7E8" stroke={INK} strokeWidth="3.8" />
            <Path d="M 26 42 Q 38 35 50 42 Q 62 49 74 42" fill="none" stroke="#F8D24A" strokeWidth="5.5" strokeLinecap="round" />
            <Circle cx="41" cy="27" r="4.8" fill="#FF7BB0" stroke={INK} strokeWidth="1.6" />
            <Circle cx="58" cy="29" r="4" fill="#FF7BB0" stroke={INK} strokeWidth="1.6" />
            <Circle cx="39" cy="60" r="5.2" fill="#77D47A" stroke={INK} strokeWidth="1.6" />
            <Circle cx="59" cy="62" r="5.5" fill="#F8D24A" stroke={INK} strokeWidth="1.6" />
            <Circle cx="49" cy="76" r="4.2" fill="#FF7BB0" stroke={INK} strokeWidth="1.6" />
          </G>
        );
      case 'diamond':
        // Colorful Flying Kite with Ribbon Tail
        return (
          <G>
            <Path d="M 50 88 Q 62 94 74 90" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
            <Polygon points="50,10 80,48 50,86 20,48" fill="#4DAAD8" stroke={INK} strokeWidth="3.8" strokeLinejoin="round" />
            <Polygon points="50,10 80,48 50,48" fill="#F8D24A" />
            <Polygon points="50,48 20,48 50,86" fill="#EC5E9B" />
            <Polygon points="50,10 80,48 50,86 20,48" fill="none" stroke={INK} strokeWidth="3.6" strokeLinejoin="round" />
            <Line x1="50" y1="10" x2="50" y2="86" stroke={INK} strokeWidth="2.6" />
            <Line x1="20" y1="48" x2="80" y2="48" stroke={INK} strokeWidth="2.6" />
            <Circle cx="66" cy="91" r="3.4" fill="#F8D24A" stroke={INK} strokeWidth="1.8" />
          </G>
        );
      case 'crescent':
        // Dreamy Golden Night Moon with Tiny Stars
        return (
          <G>
            <Path
              d="M 65 14 C 39 14 20 31 20 52 C 20 74 39 88 64 86 C 72 85 78 82 82 77 C 60 80 43 66 43 49 C 43 33 52 21 65 14 Z"
              fill="#FDE06B"
              stroke={INK}
              strokeWidth="3.8"
              strokeLinejoin="round"
            />
            <Polygon points="68,30 71,37 78,38 73,43 74,50 68,46 62,50 63,43 58,38 65,37" fill="#FFF2A6" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
            <Circle cx="76" cy="59" r="3" fill="#FFF2A6" stroke={INK} strokeWidth="1.4" />
            <Circle cx="28" cy="49" r="2.4" fill={INK} />
            <Circle cx="36" cy="49" r="2.4" fill={INK} />
            <Path d="M 29 55 Q 32.5 59 36 55" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
          </G>
        );
      case 'pentagon':
        // Cozy 5-Sided Wooden Birdhouse
        return (
          <G>
            <Polygon points="50,12 86,39 72,83 28,83 14,39" fill="#E3B16E" stroke={INK} strokeWidth="3.8" strokeLinejoin="round" />
            <Path d="M 12 40 L 50 11 L 88 40" fill="none" stroke="#C94C42" strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round" />
            <Circle cx="50" cy="50" r="12" fill="#4A3525" stroke={INK} strokeWidth="2.6" />
            <Circle cx="50" cy="67" r="3.8" fill="#8C5B32" stroke={INK} strokeWidth="2" />
            <Circle cx="50" cy="27" r="4" fill="#F8D24A" stroke={INK} strokeWidth="1.8" />
          </G>
        );
      case 'hexagon':
        // Golden Honeycomb Cell with Little Honey Bee
        return (
          <G>
            <Polygon
              points="50,11 84,30.5 84,69.5 50,89 16,69.5 16,30.5"
              fill="#F7BE34"
              stroke={INK}
              strokeWidth="3.8"
              strokeLinejoin="round"
            />
            <Polygon
              points="50,22 74,36 74,64 50,78 26,64 26,36"
              fill="#FFE073"
              stroke="#C98816"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            {/* Tiny smiling honeybee */}
            <Ellipse cx="46" cy="44" rx="5.5" ry="4" fill="#EBF9FF" stroke={INK} strokeWidth="1.6" />
            <Ellipse cx="55" cy="44" rx="5.5" ry="4" fill="#EBF9FF" stroke={INK} strokeWidth="1.6" />
            <Ellipse cx="50" cy="53" rx="11" ry="8" fill="#F8D24A" stroke={INK} strokeWidth="2.4" />
            <Line x1="47" y1="45.5" x2="47" y2="60.5" stroke={INK} strokeWidth="3" />
            <Line x1="53" y1="45.5" x2="53" y2="60.5" stroke={INK} strokeWidth="3" />
            <Circle cx="42.5" cy="51.5" r="1.5" fill={INK} />
          </G>
        );
      case 'octagon':
        // Classic Red 8-Sided STOP Sign
        return (
          <G>
            <Polygon
              points="34,12 66,12 88,34 88,66 66,88 34,88 12,66 12,34"
              fill="#E03832"
              stroke={INK}
              strokeWidth="3.8"
              strokeLinejoin="round"
            />
            <Polygon
              points="36.5,18 63.5,18 82,36.5 82,63.5 63.5,82 36.5,82 18,63.5 18,36.5"
              fill="none"
              stroke="#FFFDF7"
              strokeWidth="3.2"
              strokeLinejoin="round"
            />
            <SvgText
              x="50"
              y="57"
              fontSize="20"
              fontWeight="900"
              fill="#FFFFFF"
              textAnchor="middle"
            >
              STOP
            </SvgText>
          </G>
        );
    }
  };

  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      {renderObject()}
      {showOutlineReveal && (
        <GeometricShapeOutlineOverlay shapeId={shapeId} />
      )}
    </Svg>
  );
});

const GeometricShapeOutlineOverlay: React.FC<{ shapeId: GeometricShapeId }> = ({
  shapeId,
}) => {
  const props = {
    fill: 'none',
    stroke: '#FFE36E',
    strokeWidth: 6,
    strokeDasharray: '8 5',
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };
  switch (shapeId) {
    case 'circle':
      return <Circle cx="50" cy="50" r="37" {...props} />;
    case 'square':
      return <Rect x="18" y="20" width="64" height="64" rx="6" {...props} />;
    case 'triangle':
      return <Polygon points="50,14 86,82 14,82" {...props} />;
    case 'rectangle':
      return <Rect x="10" y="25" width="80" height="50" rx="6" {...props} />;
    case 'star':
      return (
        <Polygon
          points="50,10 61,36 89,38 67,56 74,84 50,68 26,84 33,56 11,38 39,36"
          {...props}
        />
      );
    case 'heart':
      return (
        <Path
          d="M 50 84 C 45 79 14 58 14 35 C 14 21 25 13 36 13 C 43 13 48 17 50 22 C 52 17 57 13 64 13 C 75 13 86 21 86 35 C 86 58 55 79 50 84 Z"
          {...props}
        />
      );
    case 'oval':
      return <Ellipse cx="50" cy="50" rx="26" ry="39" {...props} />;
    case 'diamond':
      return <Polygon points="50,10 80,48 50,86 20,48" {...props} />;
    case 'crescent':
      return (
        <Path
          d="M 65 14 C 39 14 20 31 20 52 C 20 74 39 88 64 86 C 72 85 78 82 82 77 C 60 80 43 66 43 49 C 43 33 52 21 65 14 Z"
          {...props}
        />
      );
    case 'pentagon':
      return <Polygon points="50,12 86,39 72,83 28,83 14,39" {...props} />;
    case 'hexagon':
      return (
        <Polygon
          points="50,11 84,30.5 84,69.5 50,89 16,69.5 16,30.5"
          {...props}
        />
      );
    case 'octagon':
      return (
        <Polygon
          points="34,12 66,12 88,34 88,66 66,88 34,88 12,66 12,34"
          {...props}
        />
      );
  }
};
