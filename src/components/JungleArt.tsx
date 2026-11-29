import React, { useId } from 'react';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  Line,
  LinearGradient,
  Path,
  Polygon,
  Rect,
  Stop,
} from 'react-native-svg';

const INK = '#2C2017';

/* -------------------------------------------------------------------------- */
/*                     WOODEN ZOO ENTRANCE SIGNPOST SVG                       */
/* -------------------------------------------------------------------------- */

export const WoodenSignpostSvg: React.FC<{ width?: number; height?: number }> = React.memo(({
  width = 270,
  height = 74,
}) => {
  const uid = useId().replace(/:/g, '');
  return (
    <Svg width={width} height={height} viewBox="0 0 280 78">
      <Defs>
        <LinearGradient id={`signWood-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#F0BC76" />
          <Stop offset="0.45" stopColor="#D18E47" />
          <Stop offset="1" stopColor="#9A5C22" />
        </LinearGradient>
        <LinearGradient id={`signInner-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#DDA05A" />
          <Stop offset="1" stopColor="#B87330" />
        </LinearGradient>
        <LinearGradient id={`signLeaf-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#85EE75" />
          <Stop offset="1" stopColor="#26853A" />
        </LinearGradient>
      </Defs>

      {/* Soft ground drop shadow */}
      <Rect x="16" y="16" width="248" height="58" rx="22" fill="#3D220D" opacity="0.26" />

      {/* Main carved wooden plank */}
      <Rect
        x="14"
        y="9"
        width="252"
        height="58"
        rx="22"
        fill={`url(#signWood-${uid})`}
        stroke="#593315"
        strokeWidth="4.5"
      />
      {/* Inset routed wood panel */}
      <Rect
        x="22"
        y="16"
        width="236"
        height="44"
        rx="15"
        fill={`url(#signInner-${uid})`}
        stroke="#8B5120"
        strokeWidth="1.8"
        opacity="0.7"
      />
      {/* Top sunlit bevel */}
      <Path
        d="M 38 14.5 L 242 14.5"
        stroke="#FFF0C8"
        strokeWidth="3.5"
        strokeLinecap="round"
        opacity="0.75"
      />
      {/* Carved wood grain curves */}
      <Path d="M 40 54 Q 100 49 156 55" stroke="#7A481B" strokeWidth="2.2" opacity="0.35" fill="none" />
      <Path d="M 184 52 Q 214 57 244 51" stroke="#7A481B" strokeWidth="2.2" opacity="0.35" fill="none" />

      {/* Brass corner rivets */}
      <Circle cx="30" cy="24" r="4.8" fill="#FFD23F" stroke="#593315" strokeWidth="2" />
      <Circle cx="250" cy="24" r="4.8" fill="#FFD23F" stroke="#593315" strokeWidth="2" />
      <Circle cx="30" cy="52" r="4.8" fill="#FFD23F" stroke="#593315" strokeWidth="2" />
      <Circle cx="250" cy="52" r="4.8" fill="#FFD23F" stroke="#593315" strokeWidth="2" />
      <Circle cx="28.6" cy="22.6" r="1.5" fill="#FFF7C8" />
      <Circle cx="248.6" cy="22.6" r="1.5" fill="#FFF7C8" />
      <Circle cx="28.6" cy="50.6" r="1.5" fill="#FFF7C8" />
      <Circle cx="248.6" cy="50.6" r="1.5" fill="#FFF7C8" />

      {/* Sprouting tropical leaves & flower accents on corners */}
      <Path
        d="M 18 18 Q -1 1 6 31 Q 17 33 18 18 Z"
        fill={`url(#signLeaf-${uid})`}
        stroke="#1C5729"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <Path
        d="M 262 18 Q 281 1 274 31 Q 263 33 262 18 Z"
        fill={`url(#signLeaf-${uid})`}
        stroke="#1C5729"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <Circle cx="13" cy="21" r="4" fill="#FF799B" stroke="#8C1E42" strokeWidth="1.4" />
      <Circle cx="267" cy="21" r="4" fill="#FF799B" stroke="#8C1E42" strokeWidth="1.4" />
    </Svg>
  );
});

/* -------------------------------------------------------------------------- */
/*                     COMPACT HOME STAR JAR ICON SVG                         */
/* -------------------------------------------------------------------------- */

const MINI_JAR_STARS = [
  { x: 31.2, y: 70.1 },
  { x: 48.8, y: 72.7 },
  { x: 40.0, y: 63.2 },
  { x: 57.6, y: 64.9 },
  { x: 26.4, y: 57.2 },
  { x: 45.6, y: 53.7 },
  { x: 60.0, y: 52.9 },
];

/** Compact storybook glass mason jar icon for the Home Screen button (zero RadialGradient) */
export const MiniStarJarIcon: React.FC<{
  starsEarned: number;
  size?: number;
}> = React.memo(({ starsEarned, size = 34 }) => {
  const uid = useId().replace(/:/g, '');
  const visibleCount = Math.min(Math.max(starsEarned, 0), 7);
  const glowOpacity = Math.min(0.42, 0.1 + visibleCount * 0.05);

  return (
    <Svg width={size} height={size} viewBox="0 0 80 86">
      <Defs>
        <LinearGradient id={`miniJarGlass-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.82" />
          <Stop offset="0.5" stopColor="#DDF6FA" stopOpacity="0.48" />
          <Stop offset="1" stopColor="#B8E8F2" stopOpacity="0.58" />
        </LinearGradient>
      </Defs>

      <Rect
        x="24"
        y="4"
        width="32"
        height="11"
        rx="4"
        fill="#D69E5E"
        stroke="#6B4728"
        strokeWidth="3"
      />
      <Rect
        x="21"
        y="13"
        width="38"
        height="8"
        rx="3.5"
        fill="#EBF9FC"
        stroke="#6B4728"
        strokeWidth="2.8"
      />
      <Path
        d="M 22 21 Q 12 25 12 38 L 12 68 Q 12 80 24 80 L 56 80 Q 68 80 68 68 L 68 38 Q 68 25 58 21 Z"
        fill={`url(#miniJarGlass-${uid})`}
        stroke="#6B4728"
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
      <Circle cx="40" cy="56" r="21" fill="#FFE97D" opacity={glowOpacity * 0.55} />
      <Circle cx="40" cy="56" r="13" fill="#FFF3A8" opacity={glowOpacity} />

      {visibleCount === 0 ? (
        <Path
          d="M 40 44 L 43 51 L 51 52 L 45 57 L 46.5 65 L 40 61 L 33.5 65 L 35 57 L 29 52 L 37 51 Z"
          fill="#FFE898"
          stroke="#C68A1E"
          strokeWidth="2"
          opacity="0.55"
        />
      ) : (
        MINI_JAR_STARS.slice(0, visibleCount).map((s, idx) => (
          <Path
            key={idx}
            d={`M ${s.x} ${s.y - 7} L ${s.x + 2.2} ${s.y - 2} L ${s.x + 7.5} ${s.y - 1.5} L ${s.x + 3.4} ${s.y + 2} L ${s.x + 4.5} ${s.y + 7} L ${s.x} ${s.y + 4.2} L ${s.x - 4.5} ${s.y + 7} L ${s.x - 3.4} ${s.y + 2} L ${s.x - 7.5} ${s.y - 1.5} L ${s.x - 2.2} ${s.y - 2} Z`}
            fill="#FFD94D"
            stroke="#B57514"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        ))
      )}

      <Path
        d="M 20 34 Q 18 50 20 66"
        stroke="#FFFFFF"
        strokeWidth="4"
        strokeLinecap="round"
        opacity="0.8"
      />
    </Svg>
  );
});

/* -------------------------------------------------------------------------- */
/*              RUSTLING JUNGLE BUSH COVER (GAME 4 PEEK-A-BOO)                */
/* -------------------------------------------------------------------------- */

export const JungleBushCoverSvg: React.FC<{ size?: number }> = React.memo(({
  size = 96,
}) => {
  const uid = useId().replace(/:/g, '');
  return (
    <Svg width={size} height={size} viewBox="0 0 110 110">
      <Defs>
        <LinearGradient id={`bsh-${uid}`} x1="0" y1="0" x2="0.2" y2="1">
          <Stop offset="0" stopColor="#7AE872" />
          <Stop offset="0.55" stopColor="#3CB854" />
          <Stop offset="1" stopColor="#1D7530" />
        </LinearGradient>
        <LinearGradient id={`gate-${uid}`} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#E6AE68" />
          <Stop offset="1" stopColor="#B87633" />
        </LinearGradient>
      </Defs>
      {/* Cute wooden zoo gate slats peeking behind bush */}
      <Rect x="18" y="18" width="14" height="74" rx="6" fill={`url(#gate-${uid})`} stroke={INK} strokeWidth="3.5" />
      <Rect x="78" y="18" width="14" height="74" rx="6" fill={`url(#gate-${uid})`} stroke={INK} strokeWidth="3.5" />
      <Rect x="14" y="34" width="82" height="12" rx="5" fill="#EAB472" stroke={INK} strokeWidth="3.2" />

      {/* Lush puffy leafy bush */}
      <Circle cx="34" cy="60" r="24" fill={`url(#bsh-${uid})`} stroke="#1A5425" strokeWidth="3.8" />
      <Circle cx="76" cy="60" r="24" fill={`url(#bsh-${uid})`} stroke="#1A5425" strokeWidth="3.8" />
      <Circle cx="55" cy="46" r="26" fill={`url(#bsh-${uid})`} stroke="#1A5425" strokeWidth="3.8" />
      <Ellipse cx="55" cy="70" rx="38" ry="22" fill={`url(#bsh-${uid})`} stroke="#1A5425" strokeWidth="3.8" />

      {/* Sunlit leaf highlights */}
      <Ellipse cx="44" cy="36" rx="10" ry="5.5" fill="#CEFDC2" opacity="0.7" />
      <Ellipse cx="72" cy="52" rx="7.5" ry="4.5" fill="#CEFDC2" opacity="0.58" />

      {/* Cheerful tropical hibiscus flower */}
      <Circle cx="76" cy="36" r="7" fill="#FF6F91" stroke={INK} strokeWidth="2.4" />
      <Circle cx="85" cy="43" r="7" fill="#FF6F91" stroke={INK} strokeWidth="2.4" />
      <Circle cx="74" cy="48" r="7" fill="#FF6F91" stroke={INK} strokeWidth="2.4" />
      <Circle cx="78" cy="42" r="4.6" fill="#FFD952" />

      {/* Golden mystery sparkle */}
      <Path d="M 32 76 L 35 68 L 38 76 L 46 79 L 38 82 L 35 90 L 32 82 L 24 79 Z" fill="#FFE066" />
    </Svg>
  );
});

/* -------------------------------------------------------------------------- */
/*                         CHUNKY STORYBOOK UI ICONS                          */
/* -------------------------------------------------------------------------- */

export const HomeIcon: React.FC<{ size?: number; color?: string }> = React.memo(({
  size = 28,
  color = '#FFFFFF',
}) => (
  <Svg width={size} height={size} viewBox="0 0 32 32">
    <Path
      d="M 4 15 L 16 4 L 28 15 L 25 15 L 25 27 Q 25 28 23 28 L 19 28 L 19 20 L 13 20 L 13 28 L 9 28 Q 7 28 7 27 L 7 15 Z"
      fill={color}
      stroke={INK}
      strokeWidth="2.2"
      strokeLinejoin="round"
    />
  </Svg>
));

export const SoundIcon: React.FC<{
  muted: boolean;
  size?: number;
  color?: string;
}> = React.memo(({ muted, size = 24, color = '#593315' }) => (
  <Svg width={size} height={size} viewBox="0 0 32 32">
    <Path
      d="M 5 12 L 11 12 L 18 6 L 18 26 L 11 20 L 5 20 Z"
      fill={color}
      strokeLinejoin="round"
    />
    {muted ? (
      <G>
        <Line x1="22" y1="11" x2="29" y2="21" stroke="#D93636" strokeWidth="3.4" strokeLinecap="round" />
        <Line x1="29" y1="11" x2="22" y2="21" stroke="#D93636" strokeWidth="3.4" strokeLinecap="round" />
      </G>
    ) : (
      <G>
        <Path d="M 22 11 Q 26 16 22 21" stroke={color} strokeWidth="3" strokeLinecap="round" fill="none" />
        <Path d="M 25.5 8 Q 31 16 25.5 24" stroke={color} strokeWidth="3" strokeLinecap="round" fill="none" />
      </G>
    )}
  </Svg>
));

export const FullscreenIcon: React.FC<{
  active: boolean;
  size?: number;
  color?: string;
}> = React.memo(({ active, size = 24, color = '#593315' }) => (
  <Svg width={size} height={size} viewBox="0 0 32 32">
    {active ? (
      <G
        stroke={color}
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      >
        <Path d="M 12 6 V 12 H 6" />
        <Path d="M 20 6 V 12 H 26" />
        <Path d="M 20 26 V 20 H 26" />
        <Path d="M 12 26 V 20 H 6" />
      </G>
    ) : (
      <G
        stroke={color}
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      >
        <Path d="M 6 12 V 6 H 12" />
        <Path d="M 20 6 H 26 V 12" />
        <Path d="M 26 20 V 26 H 20" />
        <Path d="M 12 26 H 6 V 20" />
      </G>
    )}
  </Svg>
));

export const LockIcon: React.FC<{
  unlocked?: boolean;
  size?: number;
  color?: string;
}> = React.memo(({ unlocked = false, size = 22, color = '#7A4800' }) => (
  <Svg width={size} height={size} viewBox="0 0 32 32">
    {unlocked ? (
      <Path
        d="M 10 14 L 10 10 C 10 6 21 5 22 9"
        stroke={color}
        strokeWidth="3.5"
        strokeLinecap="round"
        fill="none"
      />
    ) : (
      <Path
        d="M 10 14 L 10 10 C 10 6 22 6 22 10 L 22 14"
        stroke={color}
        strokeWidth="3.5"
        strokeLinecap="round"
        fill="none"
      />
    )}
    <Rect x="7" y="14" width="18" height="14" rx="4.5" fill={color} stroke={INK} strokeWidth="1.8" />
    <Circle cx="16" cy="21" r="2.6" fill="#FFFDF5" />
  </Svg>
));

export const StarIcon: React.FC<{
  size?: number;
  color?: string;
  filled?: boolean;
}> = React.memo(({ size = 26, color = '#FFD23F', filled = true }) => (
  <Svg width={size} height={size} viewBox="0 0 32 32">
    <Polygon
      points="16,2.5 20.2,11.2 29.8,12.4 22.6,19 24.6,28.6 16,23.8 7.4,28.6 9.4,19 2.2,12.4 11.8,11.2"
      fill={filled ? color : 'rgba(109, 76, 61, 0.16)'}
      stroke={filled ? '#9C6200' : 'rgba(109, 76, 61, 0.32)'}
      strokeWidth="2.2"
      strokeLinejoin="round"
    />
  </Svg>
));

export const PlayNextIcon: React.FC<{ size?: number; color?: string }> = React.memo(({
  size = 34,
  color = '#FFFFFF',
}) => (
  <Svg width={size} height={size} viewBox="0 0 32 32">
    <Polygon
      points="8,5 27,16 8,27"
      fill={color}
      stroke={INK}
      strokeWidth="2.2"
      strokeLinejoin="round"
    />
  </Svg>
));

export const CrownIcon: React.FC<{ size?: number; color?: string }> = React.memo(({
  size = 24,
  color = '#FFD23F',
}) => (
  <Svg width={size} height={size} viewBox="0 0 32 32">
    <Path
      d="M 4 24 L 6 10 L 12 16 L 16 7 L 20 16 L 26 10 L 28 24 Z"
      fill={color}
      stroke={INK}
      strokeWidth="2.2"
      strokeLinejoin="round"
    />
    <Circle cx="6" cy="9" r="2.4" fill="#FF7043" />
    <Circle cx="16" cy="6" r="2.6" fill="#F25757" />
    <Circle cx="26" cy="9" r="2.4" fill="#38B6FF" />
  </Svg>
));
