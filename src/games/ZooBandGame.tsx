import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import Svg, {
  Circle,
  Ellipse,
  Line,
  Path,
  Polygon,
  Rect,
} from 'react-native-svg';
import {
  AnimatedZooAnimal,
  getAnimalWeight,
} from '../components/AnimatedZooAnimal';
import { GameHeader } from '../components/GameHeader';
import { StarIcon } from '../components/JungleArt';
import { SnapBurst } from '../components/SnapBurst';
import { StoryIcon } from '../components/StorybookIcons';
import { TactileButton } from '../components/TactileButton';
import { WhitMascot } from '../components/WhitMascot';
import {
  ExhibitAnimalKind,
  ZooExhibitAnimalSvg,
} from '../components/ZooExhibitAnimals';
import { useApp } from '../context/AppContext';
import { useResponsive } from '../hooks/useResponsive';
import { soundEngine } from '../services/sound';
import { COLORS, getAnimalDisplayName } from '../theme';
import { makeInstantTapProps, markWebTouchHandled } from '../utils/webTouch';

type InstrumentId = 'piano' | 'drums' | 'guitar' | 'trumpet' | 'marimba' | 'toys';
type BeatId = 'off' | 'jungle' | 'march' | 'party';
type DrumPart = 'kick' | 'snare' | 'hihat' | 'tomHigh' | 'tomLow' | 'crash' | 'bongo' | 'cowbell';
type ToyKind = 'shaker' | 'bell' | 'whistle' | 'accordion' | 'boing' | 'harp';

const BAND_TARGET_PREFIX = 'band-target-';
const DECK_CONTAINER_ID = 'zoo-band-deck';
const STRUM_MOVE_COOLDOWN_MS = 45;

const WEB_DECK_SURFACE_STYLE: ViewStyle | null =
  Platform.OS === 'web'
    ? ({
        touchAction: 'none',
        userSelect: 'none',
        WebkitUserSelect: 'none',
        WebkitTouchCallout: 'none',
        WebkitTapHighlightColor: 'transparent',
      } as unknown as ViewStyle)
    : null;

const WEB_STRUM_TARGET_STYLE: ViewStyle | null =
  Platform.OS === 'web'
    ? ({
        cursor: 'pointer',
        touchAction: 'none',
        userSelect: 'none',
        WebkitUserSelect: 'none',
        WebkitTouchCallout: 'none',
        WebkitTapHighlightColor: 'transparent',
      } as unknown as ViewStyle)
    : null;

interface InstrumentTab {
  id: InstrumentId;
  label: string;
  spoken: string;
  bg: string;
  border: string;
  activeBg: string;
  bandmate: ExhibitAnimalKind;
}

const INSTRUMENTS: InstrumentTab[] = [
  {
    id: 'piano',
    label: 'Piano',
    spoken: 'Piano!',
    bg: '#FFF6E3',
    border: '#C87C2E',
    activeBg: '#FFD97A',
    bandmate: 'toucan',
  },
  {
    id: 'drums',
    label: 'Drums',
    spoken: 'Drums!',
    bg: '#FFE9E6',
    border: '#C74F45',
    activeBg: '#FF9E94',
    bandmate: 'monkey',
  },
  {
    id: 'guitar',
    label: 'Guitar',
    spoken: 'Guitar!',
    bg: '#FFF0DB',
    border: '#B86426',
    activeBg: '#FFB870',
    bandmate: 'lion',
  },
  {
    id: 'trumpet',
    label: 'Trumpet',
    spoken: 'Trumpet!',
    bg: '#FFF7D4',
    border: '#B68416',
    activeBg: '#FFE066',
    bandmate: 'elephant',
  },
  {
    id: 'marimba',
    label: 'Marimba',
    spoken: 'Marimba!',
    bg: '#E8F8EC',
    border: '#347A47',
    activeBg: '#8EE0A2',
    bandmate: 'toucan',
  },
  {
    id: 'toys',
    label: 'Silly Toys',
    spoken: 'Silly toys!',
    bg: '#F3EBFF',
    border: '#6C4AA8',
    activeBg: '#CBB2FF',
    bandmate: 'monkey',
  },
];

const WHITE_PIANO_KEYS = [
  { id: 'c5', label: 'C', freq: 523.25, color: '#E86258' },
  { id: 'd5', label: 'D', freq: 587.33, color: '#F09143' },
  { id: 'e5', label: 'E', freq: 659.25, color: '#F2CA46' },
  { id: 'f5', label: 'F', freq: 698.46, color: '#58B968' },
  { id: 'g5', label: 'G', freq: 783.99, color: '#47B2C9' },
  { id: 'a5', label: 'A', freq: 880.0, color: '#5596E6' },
  { id: 'b5', label: 'B', freq: 987.77, color: '#8E73D8' },
  { id: 'c6', label: 'C', freq: 1046.5, color: '#E26BA3' },
];

const BLACK_PIANO_KEYS = [
  { id: 'cs5', afterWhiteIdx: 0, freq: 554.37 },
  { id: 'ds5', afterWhiteIdx: 1, freq: 622.25 },
  { id: 'fs5', afterWhiteIdx: 3, freq: 739.99 },
  { id: 'gs5', afterWhiteIdx: 4, freq: 830.61 },
  { id: 'as5', afterWhiteIdx: 5, freq: 932.33 },
];

const DRUM_PADS: {
  id: DrumPart;
  label: string;
  bg: string;
  border: string;
  accent: string;
}[] = [
  { id: 'crash', label: 'Cymbal', bg: '#FFF5C4', border: '#B68416', accent: '#F2C13B' },
  { id: 'tomHigh', label: 'High Tom', bg: '#FFE0DB', border: '#B8453B', accent: '#EA6B60' },
  { id: 'bongo', label: 'Bongos', bg: '#FFEAD2', border: '#A85C24', accent: '#E08C45' },
  { id: 'snare', label: 'Snare', bg: '#E3F7E8', border: '#2F7D45', accent: '#56B86C' },
  { id: 'kick', label: 'Bass Drum', bg: '#DFF1FF', border: '#2A6FA3', accent: '#4CA4E3' },
  { id: 'cowbell', label: 'Cowbell', bg: '#EFE6FF', border: '#6A47A6', accent: '#9977D9' },
];

const GUITAR_STRINGS = [
  { id: 'g0', label: 'C', freq: 261.63, color: '#E86258', thickness: 6.5 },
  { id: 'g1', label: 'E', freq: 329.63, color: '#F09143', thickness: 5.5 },
  { id: 'g2', label: 'G', freq: 392.0, color: '#F2CA46', thickness: 4.8 },
  { id: 'g3', label: 'A', freq: 440.0, color: '#58B968', thickness: 4.2 },
  { id: 'g4', label: 'C', freq: 523.25, color: '#4CA4E3', thickness: 3.6 },
  { id: 'g5', label: 'E', freq: 659.25, color: '#9977D9', thickness: 3.0 },
];

const GUITAR_CHORDS: { name: string; freqs: number[] }[] = [
  { name: 'C', freqs: [261.63, 329.63, 392.0, 523.25] },
  { name: 'F', freqs: [261.63, 349.23, 440.0, 523.25] },
  { name: 'G', freqs: [293.66, 392.0, 493.88, 587.33] },
  { name: 'C', freqs: [261.63, 329.63, 392.0, 659.25] },
];

const TRUMPET_NOTES = [
  { id: 't0', label: 'C', freq: 261.63, color: '#F06A5E', dark: '#B33F36' },
  { id: 't1', label: 'D', freq: 293.66, color: '#F29743', dark: '#B3631E' },
  { id: 't2', label: 'E', freq: 329.63, color: '#F5CD47', dark: '#B38914' },
  { id: 't3', label: 'G', freq: 392.0, color: '#58B968', dark: '#2E7E40' },
  { id: 't4', label: 'A', freq: 440.0, color: '#4CA4E3', dark: '#236C9E' },
  { id: 't5', label: 'C', freq: 523.25, color: '#9977D9', dark: '#614399' },
];

const MARIMBA_BARS = [
  { id: 'm0', label: 'C', freq: 523.25, color: '#E86258', dark: '#AC3B34', heightPct: 100 },
  { id: 'm1', label: 'D', freq: 587.33, color: '#F09143', dark: '#B35F1D', heightPct: 95 },
  { id: 'm2', label: 'E', freq: 659.25, color: '#F5CE4E', dark: '#B38A16', heightPct: 90 },
  { id: 'm3', label: 'F', freq: 698.46, color: '#64BD6E', dark: '#307E3D', heightPct: 85 },
  { id: 'm4', label: 'G', freq: 783.99, color: '#4CB6C9', dark: '#247787', heightPct: 80 },
  { id: 'm5', label: 'A', freq: 880.0, color: '#569CE6', dark: '#2763A3', heightPct: 75 },
  { id: 'm6', label: 'B', freq: 987.77, color: '#8F74DA', dark: '#5A419C', heightPct: 70 },
  { id: 'm7', label: 'C', freq: 1046.5, color: '#E36DA3', dark: '#A33A6B', heightPct: 65 },
];

const TOY_PADS: {
  id: ToyKind;
  label: string;
  bg: string;
  border: string;
  accent: string;
}[] = [
  { id: 'shaker', label: 'Maraca', bg: '#FFE9E6', border: '#C74F45', accent: '#EF6D62' },
  { id: 'bell', label: 'Jingle Bell', bg: '#FFF7D4', border: '#B68416', accent: '#F2C13B' },
  { id: 'whistle', label: 'Whistle', bg: '#E0F4FF', border: '#2974A8', accent: '#48A8E8' },
  { id: 'accordion', label: 'Accordion', bg: '#FDE8F3', border: '#B3487E', accent: '#E46AA6' },
  { id: 'boing', label: 'Boing!', bg: '#E5F8E8', border: '#2F7D45', accent: '#56B86C' },
  { id: 'harp', label: 'Magic Harp', bg: '#F1E8FF', border: '#6A47A6', accent: '#9977D9' },
];

const BEATS: { id: BeatId; label: string; bpm: number; steps: DrumPart[][] }[] = [
  { id: 'off', label: 'No Beat', bpm: 108, steps: [] },
  {
    id: 'jungle',
    label: 'Jungle',
    bpm: 110,
    steps: [
      ['kick', 'hihat'],
      ['bongo'],
      ['snare', 'hihat'],
      ['bongo'],
      ['kick', 'hihat'],
      ['kick'],
      ['snare', 'hihat'],
      ['bongo'],
    ],
  },
  {
    id: 'march',
    label: 'March',
    bpm: 116,
    steps: [
      ['kick'],
      ['snare'],
      ['kick'],
      ['snare'],
      ['kick'],
      ['snare'],
      ['kick', 'cowbell'],
      ['snare'],
    ],
  },
  {
    id: 'party',
    label: 'Party',
    bpm: 122,
    steps: [
      ['kick', 'hihat'],
      ['hihat'],
      ['snare', 'cowbell'],
      ['bongo'],
      ['kick', 'hihat'],
      ['bongo'],
      ['snare', 'hihat'],
      ['tomHigh'],
    ],
  },
];

const STAGE_BANDMATES: {
  animal: ExhibitAnimalKind;
  instrument: InstrumentId;
  accent: string;
}[] = [
  { animal: 'monkey', instrument: 'drums', accent: '#FF9E94' },
  { animal: 'lion', instrument: 'guitar', accent: '#FFB870' },
  { animal: 'elephant', instrument: 'trumpet', accent: '#FFE066' },
  { animal: 'toucan', instrument: 'piano', accent: '#8EE0A2' },
];

const INK = '#4A3525';

/** Custom flat-SVG storybook instrument icons (zero emojis!) */
const InstrumentIconSvg: React.FC<{ id: InstrumentId; size: number }> = ({ id, size }) => {
  switch (id) {
    case 'piano':
      return (
        <Svg width={size} height={size} viewBox="0 0 40 40">
          <Rect x="4" y="8" width="32" height="24" rx="5" fill="#FFFDF7" stroke={INK} strokeWidth="2.6" />
          <Line x1="12" y1="8" x2="12" y2="32" stroke={INK} strokeWidth="2" />
          <Line x1="20" y1="8" x2="20" y2="32" stroke={INK} strokeWidth="2" />
          <Line x1="28" y1="8" x2="28" y2="32" stroke={INK} strokeWidth="2" />
          <Rect x="9" y="8" width="6" height="14" rx="2" fill={INK} />
          <Rect x="17" y="8" width="6" height="14" rx="2" fill={INK} />
          <Rect x="25" y="8" width="6" height="14" rx="2" fill={INK} />
          <Rect x="5.5" y="26" width="5.5" height="4.5" rx="1.5" fill="#E86258" />
          <Rect x="13.5" y="26" width="5.5" height="4.5" rx="1.5" fill="#F2CA46" />
          <Rect x="21.5" y="26" width="5.5" height="4.5" rx="1.5" fill="#58B968" />
          <Rect x="29.5" y="26" width="5" height="4.5" rx="1.5" fill="#4CA4E3" />
        </Svg>
      );
    case 'drums':
      return (
        <Svg width={size} height={size} viewBox="0 0 40 40">
          <Line x1="9" y1="7" x2="18" y2="15" stroke="#8C5B32" strokeWidth="3" strokeLinecap="round" />
          <Circle cx="8.5" cy="6.5" r="2.5" fill="#FFD97A" stroke={INK} strokeWidth="1.6" />
          <Line x1="31" y1="7" x2="22" y2="15" stroke="#8C5B32" strokeWidth="3" strokeLinecap="round" />
          <Circle cx="31.5" cy="6.5" r="2.5" fill="#FFD97A" stroke={INK} strokeWidth="1.6" />
          <Path d="M 7 17 L 7 29 C 7 33 13 35 20 35 C 27 35 33 33 33 29 L 33 17 Z" fill="#EA6B60" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
          <Path d="M 8 22 L 14 31 L 20 22 L 26 31 L 32 22" fill="none" stroke="#FFF4D1" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <Ellipse cx="20" cy="17" rx="13" ry="4.5" fill="#FFF7E2" stroke={INK} strokeWidth="2.5" />
        </Svg>
      );
    case 'guitar':
      return (
        <Svg width={size} height={size} viewBox="0 0 40 40">
          <Line x1="22" y1="18" x2="33" y2="7" stroke="#8C5B32" strokeWidth="4.5" strokeLinecap="round" />
          <Rect x="30" y="4" width="7" height="7" rx="2" fill="#D98B43" stroke={INK} strokeWidth="2.2" />
          <Circle cx="15" cy="25" r="10.5" fill="#F29F4B" stroke={INK} strokeWidth="2.6" />
          <Circle cx="21" cy="19" r="6.8" fill="#F29F4B" stroke={INK} strokeWidth="2.4" />
          <Circle cx="18" cy="22" r="4" fill={INK} />
          <Line x1="12" y1="28" x2="17" y2="23" stroke="#FFFDF5" strokeWidth="2.2" strokeLinecap="round" />
        </Svg>
      );
    case 'trumpet':
      return (
        <Svg width={size} height={size} viewBox="0 0 40 40">
          <Path d="M 5 21 L 25 21 L 34 12 L 34 30 L 25 21" fill="#FFD24C" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
          <Rect x="12" y="13" width="3" height="8" rx="1.2" fill="#FFE88A" stroke={INK} strokeWidth="1.8" />
          <Rect x="17" y="13" width="3" height="8" rx="1.2" fill="#FFE88A" stroke={INK} strokeWidth="1.8" />
          <Rect x="22" y="13" width="3" height="8" rx="1.2" fill="#FFE88A" stroke={INK} strokeWidth="1.8" />
          <Path d="M 11 21 C 11 28 24 28 24 21" fill="none" stroke="#F0B82E" strokeWidth="3.2" strokeLinecap="round" />
          <Circle cx="5.5" cy="21" r="2.4" fill="#FFE88A" stroke={INK} strokeWidth="1.8" />
        </Svg>
      );
    case 'marimba':
      return (
        <Svg width={size} height={size} viewBox="0 0 40 40">
          <Line x1="4" y1="18" x2="36" y2="18" stroke="#8C5B32" strokeWidth="3.5" strokeLinecap="round" />
          <Line x1="4" y1="26" x2="36" y2="26" stroke="#8C5B32" strokeWidth="3.5" strokeLinecap="round" />
          <Rect x="6" y="7" width="5.5" height="26" rx="2.6" fill="#E86258" stroke={INK} strokeWidth="2" />
          <Rect x="13.5" y="9.5" width="5.5" height="21" rx="2.6" fill="#F2CA46" stroke={INK} strokeWidth="2" />
          <Rect x="21" y="12" width="5.5" height="16.5" rx="2.6" fill="#58B968" stroke={INK} strokeWidth="2" />
          <Rect x="28.5" y="14.5" width="5.5" height="12" rx="2.6" fill="#4CA4E3" stroke={INK} strokeWidth="2" />
        </Svg>
      );
    case 'toys':
      return (
        <Svg width={size} height={size} viewBox="0 0 40 40">
          <Line x1="17" y1="23" x2="8" y2="33" stroke="#C88240" strokeWidth="4.8" strokeLinecap="round" />
          <Ellipse cx="24" cy="16" rx="9" ry="10.5" transform="rotate(35 24 16)" fill="#B68DF2" stroke={INK} strokeWidth="2.6" />
          <Path d="M 17 14 L 29 21" stroke="#FFD952" strokeWidth="3.2" strokeLinecap="round" />
          <Circle cx="26" cy="11" r="2" fill="#FFFDF5" />
          <Circle cx="20" cy="20" r="1.8" fill="#FFFDF5" />
          <Circle cx="33" cy="8" r="2.2" fill="#FFD952" />
          <Circle cx="35" cy="15" r="1.6" fill="#FF7C9C" />
        </Svg>
      );
  }
};

/** Custom flat-SVG illustrations for individual drum pads */
const DrumPadArtSvg: React.FC<{ part: DrumPart; size: number; accent: string }> = ({
  part,
  size,
  accent,
}) => {
  switch (part) {
    case 'crash':
      return (
        <Svg width={size} height={size} viewBox="0 0 56 48">
          <Line x1="28" y1="18" x2="28" y2="44" stroke={INK} strokeWidth="3.2" strokeLinecap="round" />
          <Line x1="28" y1="38" x2="18" y2="45" stroke={INK} strokeWidth="3" strokeLinecap="round" />
          <Line x1="28" y1="38" x2="38" y2="45" stroke={INK} strokeWidth="3" strokeLinecap="round" />
          <Ellipse cx="28" cy="18" rx="23" ry="8" fill={accent} stroke={INK} strokeWidth="2.8" />
          <Ellipse cx="28" cy="17" rx="7" ry="3.2" fill="#FFF2B2" stroke={INK} strokeWidth="2.2" />
          <Circle cx="10" cy="8" r="2.2" fill="#F2C13B" />
          <Circle cx="46" cy="9" r="2.4" fill="#F2C13B" />
        </Svg>
      );
    case 'bongo':
      return (
        <Svg width={size} height={size} viewBox="0 0 56 48">
          <Rect x="22" y="21" width="12" height="7" rx="2" fill="#8C5B32" stroke={INK} strokeWidth="2.2" />
          <Path d="M 6 15 L 9 37 C 10 41 18 41 19 37 L 23 15 Z" fill={accent} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
          <Ellipse cx="14.5" cy="15" rx="8.5" ry="4" fill="#FFF4D6" stroke={INK} strokeWidth="2.4" />
          <Path d="M 31 13 L 34 39 C 35 43 46 43 47 39 L 51 13 Z" fill="#C97332" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
          <Ellipse cx="41" cy="13" rx="10" ry="4.5" fill="#FFF4D6" stroke={INK} strokeWidth="2.4" />
        </Svg>
      );
    case 'kick':
      return (
        <Svg width={size} height={size} viewBox="0 0 56 48">
          <Circle cx="28" cy="24" r="19" fill={accent} stroke={INK} strokeWidth="3" />
          <Circle cx="28" cy="24" r="14" fill="#FFFDF5" stroke={INK} strokeWidth="2.2" />
          <Polygon
            points="28,13 30.8,20.2 38.5,20.5 32.4,25.2 34.5,32.6 28,28.2 21.5,32.6 23.6,25.2 17.5,20.5 25.2,20.2"
            fill="#FFD24C"
            stroke={INK}
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </Svg>
      );
    case 'cowbell':
      return (
        <Svg width={size} height={size} viewBox="0 0 56 48">
          <Rect x="23" y="5" width="10" height="7" rx="3" fill="#FFF4D6" stroke={INK} strokeWidth="2.4" />
          <Path d="M 18 12 L 38 12 L 45 40 C 45 42 11 42 11 40 Z" fill={accent} stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
          <Ellipse cx="28" cy="40" rx="16.5" ry="3.6" fill="#4A3525" />
          <Line x1="20" y1="22" x2="36" y2="22" stroke="#FFFDF5" strokeWidth="2.8" strokeLinecap="round" />
        </Svg>
      );
    case 'snare':
    case 'tomHigh':
    default:
      return (
        <Svg width={size} height={size} viewBox="0 0 56 48">
          <Path d="M 9 16 L 9 35 C 9 40 17 43 28 43 C 39 43 47 40 47 35 L 47 16 Z" fill={accent} stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
          <Path d="M 11 23 L 19 36 L 28 23 L 37 36 L 45 23" fill="none" stroke="#FFF8E2" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
          <Ellipse cx="28" cy="16" rx="19" ry="6.2" fill="#FFF9E8" stroke={INK} strokeWidth="2.8" />
        </Svg>
      );
  }
};

/** Custom flat-SVG illustrations for silly toy sound pads */
const ToyPadArtSvg: React.FC<{ kind: ToyKind; size: number; accent: string }> = ({
  kind,
  size,
  accent,
}) => {
  switch (kind) {
    case 'shaker':
      return (
        <Svg width={size} height={size} viewBox="0 0 56 48">
          <Line x1="24" y1="27" x2="11" y2="41" stroke="#C88240" strokeWidth="6" strokeLinecap="round" />
          <Ellipse cx="32" cy="19" rx="11.5" ry="13.5" transform="rotate(38 32 19)" fill={accent} stroke={INK} strokeWidth="2.8" />
          <Path d="M 23 16 L 39 25" stroke="#FFD952" strokeWidth="4" strokeLinecap="round" />
          <Circle cx="34" cy="13" r="2.2" fill="#FFFDF5" />
          <Circle cx="28" cy="24" r="2.2" fill="#FFFDF5" />
        </Svg>
      );
    case 'bell':
      return (
        <Svg width={size} height={size} viewBox="0 0 56 48">
          <Circle cx="28" cy="39" r="5" fill="#C97B18" stroke={INK} strokeWidth="2.4" />
          <Path d="M 28 7 C 18 7 14 16 14 26 L 9 35 L 47 35 L 42 26 C 42 16 38 7 28 7 Z" fill={accent} stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
          <Circle cx="28" cy="7" r="3.4" fill="#FFF2B2" stroke={INK} strokeWidth="2.2" />
          <Path d="M 21 15 C 19 19 19 24 19 27" stroke="#FFFDF5" strokeWidth="2.6" strokeLinecap="round" />
        </Svg>
      );
    case 'whistle':
      return (
        <Svg width={size} height={size} viewBox="0 0 56 48">
          <Line x1="35" y1="17" x2="49" y2="8" stroke="#A8B8C8" strokeWidth="4" strokeLinecap="round" />
          <Circle cx="49" cy="8" r="3.8" fill="#FFD24C" stroke={INK} strokeWidth="2.2" />
          <Path d="M 9 35 L 36 16 L 41 23 L 14 42 Z" fill={accent} stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
          <Circle cx="10" cy="39" r="4.2" fill="#FFFDF5" stroke={INK} strokeWidth="2.4" />
        </Svg>
      );
    case 'accordion':
      return (
        <Svg width={size} height={size} viewBox="0 0 56 48">
          <Rect x="7" y="10" width="10" height="28" rx="4" fill={accent} stroke={INK} strokeWidth="2.6" />
          <Rect x="39" y="10" width="10" height="28" rx="4" fill={accent} stroke={INK} strokeWidth="2.6" />
          <Path d="M 17 13 L 22 10 L 26 14 L 30 10 L 34 14 L 39 13 L 39 35 L 34 38 L 30 34 L 26 38 L 22 34 L 17 35 Z" fill="#FFF4E0" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
          <Line x1="22" y1="10" x2="22" y2="34" stroke={INK} strokeWidth="1.8" />
          <Line x1="26" y1="14" x2="26" y2="38" stroke={INK} strokeWidth="1.8" />
          <Line x1="30" y1="10" x2="30" y2="34" stroke={INK} strokeWidth="1.8" />
          <Line x1="34" y1="14" x2="34" y2="38" stroke={INK} strokeWidth="1.8" />
        </Svg>
      );
    case 'boing':
      return (
        <Svg width={size} height={size} viewBox="0 0 56 48">
          <Path
            d="M 14 39 C 14 33 42 33 42 29 C 42 25 14 25 14 21 C 14 17 42 17 42 13 C 42 9 18 9 18 9"
            fill="none"
            stroke={accent}
            strokeWidth="5.2"
            strokeLinecap="round"
          />
          <Path
            d="M 14 39 C 14 33 42 33 42 29 C 42 25 14 25 14 21 C 14 17 42 17 42 13 C 42 9 18 9 18 9"
            fill="none"
            stroke={INK}
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <Circle cx="18" cy="9" r="4.5" fill="#FFD24C" stroke={INK} strokeWidth="2.2" />
        </Svg>
      );
    case 'harp':
      return (
        <Svg width={size} height={size} viewBox="0 0 56 48">
          <Path d="M 15 41 L 15 9 C 24 8 34 15 43 13 L 36 41 Z" fill="none" stroke="#E0A52B" strokeWidth="5.5" strokeLinejoin="round" />
          <Path d="M 15 41 L 15 9 C 24 8 34 15 43 13 L 36 41 Z" fill="none" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
          <Line x1="21" y1="11" x2="21" y2="40" stroke={accent} strokeWidth="2.2" />
          <Line x1="27" y1="13" x2="27" y2="40" stroke="#F09143" strokeWidth="2.2" />
          <Line x1="33" y1="14" x2="33" y2="40" stroke="#4CA4E3" strokeWidth="2.2" />
          <Rect x="11" y="38" width="30" height="6" rx="3" fill="#F2C13B" stroke={INK} strokeWidth="2.2" />
        </Svg>
      );
  }
};

/** Floating musical note particle on the bandstand stage */
interface FloatingNote {
  id: number;
  xPct: number;
  color: string;
}

const FloatingStageNote: React.FC<{ note: FloatingNote; onDone: (id: number) => void }> = ({
  note,
  onDone,
}) => {
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(anim, {
      toValue: 1,
      duration: 880,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start(() => onDone(note.id));
  }, [anim, note.id, onDone]);

  const translateY = anim.interpolate({ inputRange: [0, 1], outputRange: [0, -68] });
  const translateX = anim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0, note.id % 2 === 0 ? 12 : -12, note.id % 2 === 0 ? -6 : 6],
  });
  const opacity = anim.interpolate({ inputRange: [0, 0.2, 0.78, 1], outputRange: [0, 1, 1, 0] });
  const scale = anim.interpolate({ inputRange: [0, 0.25, 1], outputRange: [0.55, 1.15, 0.9] });

  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: `${note.xPct}%`,
        bottom: 24,
        opacity,
        transform: [{ translateY }, { translateX }, { scale }],
        zIndex: 25,
      }}
    >
      <Svg width={28} height={28} viewBox="0 0 36 36">
        <Path
          d="M 14 25 L 14 8 L 29 5 L 29 22"
          stroke={INK}
          strokeWidth="5.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
        <Path
          d="M 14 25 L 14 8 L 29 5 L 29 22"
          stroke={note.color}
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
        <Circle cx="10.5" cy="25.5" r="4.5" fill={note.color} stroke={INK} strokeWidth="2" />
        <Circle cx="25.5" cy="22.5" r="4.5" fill={note.color} stroke={INK} strokeWidth="2" />
      </Svg>
    </Animated.View>
  );
};

/** Interactive animated bandmate standing on stage */
const StageBandmate: React.FC<{
  animal: ExhibitAnimalKind;
  size: number;
  isSpotlight: boolean;
  bounceTick: number;
  partyActive: boolean;
  onTap: () => void;
}> = ({ animal, size, isSpotlight, bounceTick, partyActive, onTap }) => {
  const hop = useRef(new Animated.Value(0)).current;
  const tapProps = makeInstantTapProps(onTap);

  useEffect(() => {
    if (!bounceTick && !partyActive) return;
    hop.setValue(0);
    Animated.sequence([
      Animated.timing(hop, {
        toValue: -15,
        duration: 115,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.spring(hop, {
        toValue: 0,
        friction: 4.2,
        tension: 190,
        useNativeDriver: true,
      }),
    ]).start();
  }, [bounceTick, partyActive, hop]);

  return (
    <Pressable
      onPress={tapProps.onPress}
      accessibilityRole="button"
      accessibilityLabel={`Jam with ${getAnimalDisplayName(animal)}`}
      style={[styles.bandmateWrap, tapProps.webStyle]}
      {...tapProps.webProps}
    >
      <Animated.View
        pointerEvents="none"
        style={{
          alignItems: 'center',
          transform: [{ translateY: hop }, { scale: isSpotlight ? 1.12 : 0.96 }],
        }}
      >
        <AnimatedZooAnimal
          size={size}
          seed={animal.charCodeAt(0)}
          weight={getAnimalWeight(animal)}
          state={partyActive ? 'celebrate' : 'idle'}
        >
          <ZooExhibitAnimalSvg animal={animal} size={size} />
        </AnimatedZooAnimal>
      </Animated.View>
      {bounceTick > 0 && (
        <View style={styles.bandmateBurst} pointerEvents="none">
          <SnapBurst key={bounceTick} size={Math.round(size * 1.15)} />
        </View>
      )}
    </Pressable>
  );
};

/**
 * Free-Play Zoo Band:
 * Open-ended multi-instrument musical studio where kids can freely jam on
 * Piano, Drum Kit, Guitar, Trumpet, Marimba, and Silly Sound Toys over live
 * backing beats alongside Whit & 4 animated zoo bandmates!
 */
export const ZooBandGame: React.FC = () => {
  const { addStar, collectSticker, bedtimeReached } = useApp();
  const { isTablet, isTabletLandscape, height: screenH } = useResponsive();

  const [instrument, setInstrument] = useState<InstrumentId>('piano');
  const [activeBeat, setActiveBeat] = useState<BeatId>('off');
  const [beatStep, setBeatStep] = useState(0);
  const [activeKeys, setActiveKeys] = useState<Record<string, boolean>>({});
  const [chordIndex, setChordIndex] = useState(0);
  const [bandmateTicks, setBandmateTicks] = useState<Record<string, number>>({});
  const [whitMood, setWhitMood] = useState<'wave' | 'happy' | 'cheer'>('wave');
  const [partyActive, setPartyActive] = useState(false);
  const [floatingNotes, setFloatingNotes] = useState<FloatingNote[]>([]);
  const [starToastVisible, setStarToastVisible] = useState(false);

  const noteIdRef = useRef(1);
  const totalNotesRef = useRef(0);
  const triedInstrumentsRef = useRef<Set<InstrumentId>>(new Set(['piano']));
  const starAwardedRef = useRef(false);
  const keyTimersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const strumWaveTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const whitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const partyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const starToastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Unified strumming & glissando state (supports multi-touch and mouse drag across all 6 decks)
  const deckViewRef = useRef<React.ComponentRef<typeof View>>(null);
  const triggerMapRef = useRef<Record<string, () => void>>({});
  const activePointersRef = useRef<
    Map<string, { targetId: string | null; x: number; y: number }>
  >(new Map());
  const lastMoveTriggerAtRef = useRef<Map<string, number>>(new Map());
  const lastTouchAtRef = useRef(0);
  const lastDirectInputAtRef = useRef(0);

  const clearAllActiveKeys = useCallback(() => {
    keyTimersRef.current.forEach((timer) => clearTimeout(timer));
    keyTimersRef.current.clear();
    strumWaveTimersRef.current.forEach((timer) => clearTimeout(timer));
    strumWaveTimersRef.current = [];
    setActiveKeys({});
  }, []);

  // Welcome greeting once on entry
  useEffect(() => {
    const t = setTimeout(() => {
      soundEngine.speakWord('Zoo Band!');
    }, 260);
    return () => {
      clearTimeout(t);
      clearAllActiveKeys();
      if (whitTimerRef.current) clearTimeout(whitTimerRef.current);
      if (partyTimerRef.current) clearTimeout(partyTimerRef.current);
      if (starToastTimerRef.current) clearTimeout(starToastTimerRef.current);
    };
  }, [clearAllActiveKeys]);

  // Unified web touch + mouse strumming & glissando across every instrument deck
  useEffect(() => {
    if (
      Platform.OS !== 'web' ||
      typeof document === 'undefined' ||
      typeof window === 'undefined'
    ) {
      return;
    }

    const refNode = deckViewRef.current as unknown;
    const deckEl: HTMLElement | null =
      typeof HTMLElement !== 'undefined' && refNode instanceof HTMLElement
        ? refNode
        : document.getElementById(DECK_CONTAINER_ID);
    if (!deckEl) return;

    const hitTestBandTarget = (clientX: number, clientY: number): string | null => {
      if (typeof document.elementFromPoint !== 'function') return null;
      const el = document.elementFromPoint(clientX, clientY);
      if (!el || typeof el.closest !== 'function') return null;
      const targetEl = el.closest(`[id^="${BAND_TARGET_PREFIX}"]`);
      if (!targetEl || !targetEl.id) return null;
      return targetEl.id.slice(BAND_TARGET_PREFIX.length);
    };

    const fireTarget = (targetId: string, isMove: boolean) => {
      const cb = triggerMapRef.current[targetId];
      if (!cb) return;
      const now = Date.now();
      if (isMove) {
        const prevAt = lastMoveTriggerAtRef.current.get(targetId) ?? 0;
        if (now - prevAt < STRUM_MOVE_COOLDOWN_MS) return;
      }
      lastMoveTriggerAtRef.current.set(targetId, now);
      cb();
    };

    const startPointer = (
      key: string,
      clientX: number,
      clientY: number,
      isTouch: boolean
    ) => {
      soundEngine.unlock();
      const now = Date.now();
      lastDirectInputAtRef.current = now;
      if (isTouch) {
        lastTouchAtRef.current = now;
        markWebTouchHandled();
      }
      const targetId = hitTestBandTarget(clientX, clientY);
      activePointersRef.current.set(key, { targetId, x: clientX, y: clientY });
      if (targetId) {
        fireTarget(targetId, false);
      }
    };

    const movePointer = (
      key: string,
      clientX: number,
      clientY: number,
      isTouch: boolean
    ) => {
      const state = activePointersRef.current.get(key);
      if (!state) return;
      const now = Date.now();
      lastDirectInputAtRef.current = now;
      if (isTouch) {
        lastTouchAtRef.current = now;
        markWebTouchHandled();
      }

      const dx = clientX - state.x;
      const dy = clientY - state.y;
      const dist = Math.hypot(dx, dy);
      // Sample along fast swipe segments every ~10px so quick strums never skip strings/keys
      const steps = dist > 12 ? Math.min(24, Math.ceil(dist / 10)) : 1;
      let currentTarget = state.targetId;

      for (let s = 1; s <= steps; s++) {
        const ratio = s / steps;
        const sx = state.x + dx * ratio;
        const sy = state.y + dy * ratio;
        const hitId = hitTestBandTarget(sx, sy);
        if (hitId !== currentTarget) {
          currentTarget = hitId;
          if (hitId) {
            fireTarget(hitId, true);
          }
        }
      }

      state.targetId = currentTarget;
      state.x = clientX;
      state.y = clientY;
    };

    const endPointer = (key: string, isTouch: boolean) => {
      activePointersRef.current.delete(key);
      const now = Date.now();
      lastDirectInputAtRef.current = now;
      if (isTouch) {
        lastTouchAtRef.current = now;
        markWebTouchHandled();
      }
    };

    const onTouchStart = (e: TouchEvent) => {
      if (e.cancelable) e.preventDefault();
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        startPointer(`t-${t.identifier}`, t.clientX, t.clientY, true);
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.cancelable) e.preventDefault();
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        const key = `t-${t.identifier}`;
        if (!activePointersRef.current.has(key)) {
          startPointer(key, t.clientX, t.clientY, true);
        } else {
          movePointer(key, t.clientX, t.clientY, true);
        }
      }
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (e.cancelable) e.preventDefault();
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        endPointer(`t-${t.identifier}`, true);
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      if (e.button !== undefined && e.button !== 0) return;
      if (Date.now() - lastTouchAtRef.current < 650) return;
      startPointer(`p-${e.pointerId}`, e.clientX, e.clientY, false);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const key = `p-${e.pointerId}`;
      if (!activePointersRef.current.has(key)) return;
      if (typeof e.buttons === 'number' && (e.buttons & 1) === 0) {
        endPointer(key, false);
        return;
      }
      movePointer(key, e.clientX, e.clientY, false);
    };

    const onPointerUp = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const key = `p-${e.pointerId}`;
      if (!activePointersRef.current.has(key)) return;
      endPointer(key, false);
    };

    const onWindowBlur = () => {
      activePointersRef.current.clear();
    };

    deckEl.addEventListener('touchstart', onTouchStart, { passive: false });
    deckEl.addEventListener('touchmove', onTouchMove, { passive: false });
    deckEl.addEventListener('touchend', onTouchEnd, { passive: false });
    deckEl.addEventListener('touchcancel', onTouchEnd, { passive: false });
    deckEl.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    window.addEventListener('blur', onWindowBlur);

    return () => {
      deckEl.removeEventListener('touchstart', onTouchStart);
      deckEl.removeEventListener('touchmove', onTouchMove);
      deckEl.removeEventListener('touchend', onTouchEnd);
      deckEl.removeEventListener('touchcancel', onTouchEnd);
      deckEl.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      window.removeEventListener('blur', onWindowBlur);
      activePointersRef.current.clear();
    };
  }, []);

  // Live backing drum beat loop
  useEffect(() => {
    if (activeBeat === 'off' || bedtimeReached) {
      setBeatStep(0);
      return;
    }
    const spec = BEATS.find((b) => b.id === activeBeat);
    if (!spec || spec.steps.length === 0) return;

    const stepMs = Math.round((60 / spec.bpm / 2) * 1000); // 8th-note groove
    let step = 0;

    const triggerStep = () => {
      const parts = spec.steps[step % spec.steps.length];
      for (const p of parts) {
        soundEngine.playDrum(p, 0.52);
      }
      setBeatStep(step % spec.steps.length);
      step += 1;
    };

    triggerStep();
    const interval = setInterval(triggerStep, stepMs);
    return () => clearInterval(interval);
  }, [activeBeat, bedtimeReached]);

  const removeNote = useCallback((id: number) => {
    setFloatingNotes((prev) => prev.filter((n) => n.id !== id));
  }, []);

  const spawnNote = useCallback((color: string, xPct?: number) => {
    const id = ++noteIdRef.current;
    const x = xPct ?? 14 + Math.random() * 72;
    setFloatingNotes((prev) => [...prev.slice(-10), { id, xPct: x, color }]);
  }, []);

  const pulseKey = useCallback((id: string, durationMs = 190) => {
    setActiveKeys((prev) => (prev[id] ? prev : { ...prev, [id]: true }));
    const existing = keyTimersRef.current.get(id);
    if (existing) clearTimeout(existing);
    const timer = setTimeout(() => {
      keyTimersRef.current.delete(id);
      setActiveKeys((prev) => {
        if (!prev[id]) return prev;
        const next = { ...prev };
        delete next[id];
        return next;
      });
    }, durationMs);
    keyTimersRef.current.set(id, timer);
  }, []);

  const bumpBandActivity = useCallback(
    (bandmate: ExhibitAnimalKind, noteColor: string, xPct?: number) => {
      const now = Date.now();
      setBandmateTicks((prev) => ({ ...prev, [bandmate]: now }));
      spawnNote(noteColor, xPct);

      setWhitMood('happy');
      if (whitTimerRef.current) clearTimeout(whitTimerRef.current);
      whitTimerRef.current = setTimeout(() => {
        setWhitMood((m) => (m === 'happy' ? 'wave' : m));
      }, 950);

      totalNotesRef.current += 1;
      if (
        !starAwardedRef.current &&
        (totalNotesRef.current >= 14 || triedInstrumentsRef.current.size >= 3)
      ) {
        starAwardedRef.current = true;
        addStar(1);
        setStarToastVisible(true);
        setWhitMood('cheer');
        soundEngine.playStarCollect(3);
        soundEngine.speakWord('You earned a star!', { queue: true });
        if (starToastTimerRef.current) clearTimeout(starToastTimerRef.current);
        starToastTimerRef.current = setTimeout(() => {
          starToastTimerRef.current = null;
          setStarToastVisible(false);
        }, 3000);
      }
    },
    [addStar, spawnNote]
  );

  const handleSelectInstrument = useCallback(
    (tab: InstrumentTab) => {
      soundEngine.unlock();
      soundEngine.playPop();
      soundEngine.speakWord(tab.spoken);
      activePointersRef.current.clear();
      lastMoveTriggerAtRef.current.clear();
      clearAllActiveKeys();
      setInstrument(tab.id);
      triedInstrumentsRef.current.add(tab.id);
      setBandmateTicks((prev) => ({ ...prev, [tab.bandmate]: Date.now() }));
    },
    [clearAllActiveKeys]
  );

  const handleTapBandmate = useCallback(
    (mate: (typeof STAGE_BANDMATES)[number]) => {
      soundEngine.unlock();
      soundEngine.playAnimalSound(mate.animal);
      soundEngine.speakWord(mate.animal === 'gorilla' ? 'Whit' : mate.animal);
      collectSticker(mate.animal);
      setBandmateTicks((prev) => ({ ...prev, [mate.animal]: Date.now() }));
      spawnNote(mate.accent);
      if (mate.instrument === 'drums') {
        soundEngine.playDrum('bongo');
      } else if (mate.instrument === 'guitar') {
        soundEngine.playGuitarStrum(GUITAR_CHORDS[0].freqs);
      } else if (mate.instrument === 'trumpet') {
        soundEngine.playTrumpetNote(523.25);
      } else {
        soundEngine.playPianoNote(659.25);
      }
    },
    [collectSticker, spawnNote]
  );

  const handleDanceParty = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playBandFanfare();
    soundEngine.speakWord('Dance party!');
    setPartyActive(true);
    setWhitMood('cheer');
    const now = Date.now();
    setBandmateTicks({
      monkey: now,
      lion: now + 1,
      elephant: now + 2,
      toucan: now + 3,
    });
    ['#E86258', '#F2CA46', '#58B968', '#4CA4E3', '#9977D9'].forEach((c, i) => {
      spawnNote(c, 15 + i * 17);
    });
    if (partyTimerRef.current) clearTimeout(partyTimerRef.current);
    partyTimerRef.current = setTimeout(() => {
      setPartyActive(false);
      setWhitMood('wave');
    }, 2200);
  }, [spawnNote]);

  const handleCycleBeat = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playPop();
    setActiveBeat((prev) => {
      const idx = BEATS.findIndex((b) => b.id === prev);
      return BEATS[(idx + 1) % BEATS.length].id;
    });
  }, []);

  const activeInstrumentTab =
    INSTRUMENTS.find((t) => t.id === instrument) ?? INSTRUMENTS[0];
  const activeBeatSpec = BEATS.find((b) => b.id === activeBeat) ?? BEATS[0];

  const compactHeight = screenH < 720;
  const animalStageSize = isTabletLandscape
    ? 72
    : isTablet
    ? 82
    : compactHeight
    ? 52
    : 60;
  const whitStageSize = isTabletLandscape
    ? 96
    : isTablet
    ? 110
    : compactHeight
    ? 72
    : 82;

  /* ---------- Playable Instrument Decks ---------- */

  const makeDeckTargetProps = (id: string, onPlay: () => void) => {
    triggerMapRef.current[id] = onPlay;
    if (Platform.OS !== 'web') {
      return {
        nativeID: `${BAND_TARGET_PREFIX}${id}`,
        onPressIn: onPlay,
      };
    }
    return {
      nativeID: `${BAND_TARGET_PREFIX}${id}`,
      // Deck-level native touch/pointer handlers drive instant taps & strumming on web;
      // keep guarded onPress for keyboard/a11y activation without double-firing.
      onPress: () => {
        if (Date.now() - lastDirectInputAtRef.current < 500) return;
        onPlay();
      },
    };
  };

  const renderPianoDeck = () => (
    <View style={[styles.pianoCabinet, isTablet && styles.pianoCabinetTablet]}>
      <View style={styles.pianoKeysWrap}>
        {/* 8 Big White Keys with rainbow note badges */}
        <View style={styles.pianoWhiteRow}>
          {WHITE_PIANO_KEYS.map((k, idx) => {
            const active = !!activeKeys[k.id];
            const targetProps = makeDeckTargetProps(k.id, () => {
              soundEngine.unlock();
              soundEngine.playPianoNote(k.freq);
              pulseKey(k.id);
              bumpBandActivity('toucan', k.color, 12 + idx * 10);
            });
            return (
              <Pressable
                key={k.id}
                {...targetProps}
                accessibilityRole="button"
                accessibilityLabel={`Piano key ${k.label}`}
                style={[
                  styles.pianoWhiteKey,
                  active && {
                    backgroundColor: '#FFF3BF',
                    transform: [{ translateY: 4 }],
                    borderBottomWidth: 3,
                  },
                  WEB_STRUM_TARGET_STYLE,
                ]}
              >
                <View
                  pointerEvents="none"
                  style={[
                    styles.pianoColorDot,
                    { backgroundColor: k.color },
                    isTablet && { width: 34, height: 34, borderRadius: 17 },
                    active && { transform: [{ scale: 1.15 }] },
                  ]}
                >
                  <Text
                    style={[
                      styles.pianoKeyLabel,
                      isTablet && { fontSize: 16 },
                    ]}
                  >
                    {k.label}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>

        {/* Tappable & glissando-ready Black Keys positioned accurately between white keys */}
        <View
          style={[
            styles.pianoBlackOverlay,
            !isTablet && { height: '46%' },
          ]}
          pointerEvents="box-none"
        >
          {BLACK_PIANO_KEYS.map((bk) => {
            const active = !!activeKeys[bk.id];
            const keyW = isTablet ? 7.2 : 9.0;
            const leftPct = (bk.afterWhiteIdx + 1) * 12.5 - keyW / 2;
            const targetProps = makeDeckTargetProps(bk.id, () => {
              soundEngine.unlock();
              soundEngine.playPianoNote(bk.freq);
              pulseKey(bk.id);
              bumpBandActivity('toucan', '#9977D9', leftPct);
            });
            return (
              <Pressable
                key={bk.id}
                {...targetProps}
                accessibilityRole="button"
                accessibilityLabel="Piano sharp key"
                style={[
                  styles.pianoBlackKey,
                  { left: `${leftPct}%`, width: `${keyW}%` },
                  active && {
                    backgroundColor: '#6E503B',
                    transform: [{ translateY: 3 }],
                  },
                  WEB_STRUM_TARGET_STYLE,
                ]}
              />
            );
          })}
        </View>
      </View>
    </View>
  );

  const renderDrumsDeck = () => (
    <View style={[styles.padGrid, isTablet && styles.padGridTablet]}>
      {DRUM_PADS.map((pad, idx) => {
        const active = !!activeKeys[pad.id];
        const targetProps = makeDeckTargetProps(pad.id, () => {
          soundEngine.unlock();
          soundEngine.playDrum(pad.id);
          pulseKey(pad.id);
          bumpBandActivity('monkey', pad.accent, 16 + (idx % 3) * 32);
        });
        return (
          <Pressable
            key={pad.id}
            {...targetProps}
            accessibilityRole="button"
            accessibilityLabel={`Play ${pad.label}`}
            style={[
              styles.instrumentPad,
              isTablet ? styles.instrumentPadTablet : styles.instrumentPadPhone,
              {
                backgroundColor: pad.bg,
                borderColor: pad.border,
              },
              active && {
                transform: [{ scale: 0.93 }],
                borderBottomWidth: 3,
              },
              WEB_STRUM_TARGET_STYLE,
            ]}
          >
            <View pointerEvents="none" style={{ alignItems: 'center', gap: 6 }}>
              <DrumPadArtSvg
                part={pad.id}
                size={isTablet ? 88 : compactHeight ? 52 : 64}
                accent={pad.accent}
              />
              <Text
                style={[styles.padLabel, isTablet && { fontSize: 17 }]}
                numberOfLines={1}
              >
                {pad.label}
              </Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );

  const renderGuitarDeck = () => {
    const currentChord = GUITAR_CHORDS[chordIndex % GUITAR_CHORDS.length];
    const strumTargetProps = makeDeckTargetProps('guitar-strum', () => {
      soundEngine.unlock();
      soundEngine.playGuitarStrum(currentChord.freqs);
      setChordIndex((c) => (c + 1) % GUITAR_CHORDS.length);
      pulseKey('guitar-strum', 240);
      GUITAR_STRINGS.forEach((str, idx) => {
        const t = setTimeout(() => {
          pulseKey(str.id, 210);
        }, idx * 28);
        strumWaveTimersRef.current.push(t);
      });
      bumpBandActivity('lion', '#FFB870', 50);
    });

    return (
      <View style={[styles.guitarBody, isTablet && styles.guitarBodyTablet]}>
        {/* Decorative circular acoustic rosette soundhole behind the strings */}
        <View style={styles.guitarSoundhole} pointerEvents="none">
          <View style={styles.guitarSoundholeRing} />
        </View>

        <View style={styles.guitarStringsCol}>
          {GUITAR_STRINGS.map((str, idx) => {
            const active = !!activeKeys[str.id];
            const targetProps = makeDeckTargetProps(str.id, () => {
              soundEngine.unlock();
              soundEngine.playGuitarNote(str.freq);
              pulseKey(str.id, 210);
              bumpBandActivity('lion', str.color, 20 + idx * 12);
            });
            return (
              <Pressable
                key={str.id}
                {...targetProps}
                accessibilityRole="button"
                accessibilityLabel={`Pluck guitar string ${str.label}`}
                style={[
                  styles.guitarStringRow,
                  active && styles.guitarStringRowActive,
                  WEB_STRUM_TARGET_STYLE,
                ]}
              >
                <View
                  pointerEvents="none"
                  style={[
                    styles.guitarPegBadge,
                    { backgroundColor: str.color },
                    active && { transform: [{ scale: 1.16 }] },
                  ]}
                >
                  <Text style={styles.guitarPegText}>{str.label}</Text>
                </View>
                <View
                  pointerEvents="none"
                  style={[
                    styles.guitarStringLine,
                    {
                      height: str.thickness,
                      backgroundColor: active ? '#FFF9D6' : str.color,
                      transform: [{ scaleY: active ? 1.85 : 1 }],
                    },
                    active && styles.guitarStringLineActive,
                  ]}
                />
              </Pressable>
            );
          })}
        </View>

        <Pressable
          {...strumTargetProps}
          accessibilityRole="button"
          accessibilityLabel="Strum guitar chord"
          style={[
            styles.strumBtn,
            isTablet && styles.strumBtnTablet,
            activeKeys['guitar-strum'] && { transform: [{ scale: 0.93 }] },
            WEB_STRUM_TARGET_STYLE,
          ]}
        >
          <View pointerEvents="none" style={{ alignItems: 'center', gap: 4 }}>
            <InstrumentIconSvg id="guitar" size={isTablet ? 42 : 34} />
            <Text style={[styles.strumBtnText, isTablet && { fontSize: 17 }]}>
              Strum!
            </Text>
          </View>
        </Pressable>
      </View>
    );
  };

  const renderTrumpetDeck = () => (
    <View style={[styles.trumpetDeck, isTablet && styles.trumpetDeckTablet]}>
      {/* Decorative Golden Trumpet Horn Banner */}
      <View style={styles.trumpetHornBanner} pointerEvents="none">
        <Svg width={isTablet ? 240 : 185} height={isTablet ? 52 : 42} viewBox="0 0 220 50">
          <Rect x="10" y="18" width="142" height="14" rx="7" fill="#FFD24C" stroke={INK} strokeWidth="3" />
          <Path
            d="M 148 18 C 168 18 184 6 206 5 L 206 45 C 184 44 168 32 148 32 Z"
            fill="#FFDC6B"
            stroke={INK}
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <Circle cx="12" cy="25" r="7" fill="#FFEBA3" stroke={INK} strokeWidth="2.8" />
          <Rect x="62" y="8" width="12" height="12" rx="3" fill="#FFF3BD" stroke={INK} strokeWidth="2.4" />
          <Rect x="88" y="8" width="12" height="12" rx="3" fill="#FFF3BD" stroke={INK} strokeWidth="2.4" />
          <Rect x="114" y="8" width="12" height="12" rx="3" fill="#FFF3BD" stroke={INK} strokeWidth="2.4" />
        </Svg>
      </View>

      {/* 6 Giant Musical Trumpet Valve Buttons */}
      <View style={[styles.trumpetRow, isTablet && { gap: 14 }]}>
        {TRUMPET_NOTES.map((tn, idx) => {
          const active = !!activeKeys[tn.id];
          const targetProps = makeDeckTargetProps(tn.id, () => {
            soundEngine.unlock();
            soundEngine.playTrumpetNote(tn.freq);
            pulseKey(tn.id);
            bumpBandActivity('elephant', tn.color, 14 + idx * 14);
          });
          return (
            <Pressable
              key={tn.id}
              {...targetProps}
              accessibilityRole="button"
              accessibilityLabel={`Play trumpet note ${tn.label}`}
              style={[
                styles.trumpetValveBtn,
                isTablet && styles.trumpetValveBtnTablet,
                {
                  backgroundColor: tn.color,
                  borderColor: tn.dark,
                },
                active && {
                  transform: [{ translateY: 5 }, { scale: 0.94 }],
                  borderBottomWidth: 3,
                },
                WEB_STRUM_TARGET_STYLE,
              ]}
            >
              <View pointerEvents="none" style={styles.trumpetValveInner}>
                <Text style={[styles.trumpetValveText, isTablet && { fontSize: 24 }]}>
                  {tn.label}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );

  const renderMarimbaDeck = () => (
    <View style={[styles.marimbaFrame, isTablet && styles.marimbaFrameTablet]}>
      <View style={styles.marimbaRailTop} pointerEvents="none" />
      <View style={styles.marimbaRailBottom} pointerEvents="none" />
      <View style={[styles.marimbaBarsRow, isTablet && { gap: 10 }]}>
        {MARIMBA_BARS.map((bar, idx) => {
          const active = !!activeKeys[bar.id];
          const targetProps = makeDeckTargetProps(bar.id, () => {
            soundEngine.unlock();
            soundEngine.playMarimbaNote(bar.freq);
            pulseKey(bar.id);
            bumpBandActivity('toucan', bar.color, 12 + idx * 10);
          });
          return (
            <Pressable
              key={bar.id}
              {...targetProps}
              accessibilityRole="button"
              accessibilityLabel={`Play marimba note ${bar.label}`}
              style={[
                styles.marimbaBar,
                {
                  height: `${bar.heightPct}%`,
                  backgroundColor: bar.color,
                  borderColor: bar.dark,
                },
                active && {
                  transform: [{ scale: 0.94 }, { translateY: 4 }],
                  borderBottomWidth: 3,
                },
                WEB_STRUM_TARGET_STYLE,
              ]}
            >
              <View pointerEvents="none" style={styles.marimbaPeg} />
              <Text style={[styles.marimbaLabel, isTablet && { fontSize: 18 }]}>
                {bar.label}
              </Text>
              <View pointerEvents="none" style={styles.marimbaPeg} />
            </Pressable>
          );
        })}
      </View>
    </View>
  );

  const renderToysDeck = () => (
    <View style={[styles.padGrid, isTablet && styles.padGridTablet]}>
      {TOY_PADS.map((pad, idx) => {
        const active = !!activeKeys[pad.id];
        const targetProps = makeDeckTargetProps(pad.id, () => {
          soundEngine.unlock();
          soundEngine.playToySound(pad.id);
          pulseKey(pad.id);
          bumpBandActivity('monkey', pad.accent, 16 + (idx % 3) * 32);
        });
        return (
          <Pressable
            key={pad.id}
            {...targetProps}
            accessibilityRole="button"
            accessibilityLabel={`Play ${pad.label}`}
            style={[
              styles.instrumentPad,
              isTablet ? styles.instrumentPadTablet : styles.instrumentPadPhone,
              {
                backgroundColor: pad.bg,
                borderColor: pad.border,
              },
              active && {
                transform: [{ scale: 0.93 }],
                borderBottomWidth: 3,
              },
              WEB_STRUM_TARGET_STYLE,
            ]}
          >
            <View pointerEvents="none" style={{ alignItems: 'center', gap: 6 }}>
              <ToyPadArtSvg
                kind={pad.id}
                size={isTablet ? 88 : compactHeight ? 52 : 64}
                accent={pad.accent}
              />
              <Text
                style={[styles.padLabel, isTablet && { fontSize: 17 }]}
                numberOfLines={1}
              >
                {pad.label}
              </Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );

  const renderActiveDeck = () => {
    triggerMapRef.current = {};
    switch (instrument) {
      case 'piano':
        return renderPianoDeck();
      case 'drums':
        return renderDrumsDeck();
      case 'guitar':
        return renderGuitarDeck();
      case 'trumpet':
        return renderTrumpetDeck();
      case 'marimba':
        return renderMarimbaDeck();
      case 'toys':
        return renderToysDeck();
    }
  };

  return (
    <View style={styles.root}>
      <GameHeader
        totalSteps={0}
        completedSteps={0}
        centerTitle="Zoo Band"
        centerIcon="music"
      />

      <View
        style={[
          styles.content,
          isTablet && styles.contentTablet,
          isTabletLandscape && styles.contentLandscape,
        ]}
      >
        {/* Upper Animated Jungle Bandstand Stage */}
        <View style={[styles.stageCard, isTablet && styles.stageCardTablet]}>
          {/* Festive Storybook Bunting Flags */}
          <View style={styles.buntingRow} pointerEvents="none">
            {['#EF6D62', '#F5CE4E', '#58B968', '#4CA4E3', '#B68DF2', '#F09143', '#E46AA6'].map(
              (c, i) => (
                <Svg key={i} width={28} height={18} viewBox="0 0 28 18">
                  <Polygon
                    points="2,0 26,0 14,16"
                    fill={c}
                    stroke={INK}
                    strokeWidth="2"
                    strokeLinejoin="round"
                  />
                </Svg>
              )
            )}
          </View>

          {/* Stage Action Bar: Beat Loop + Dance Party */}
          <View style={styles.stageControlsRow}>
            <TactileButton
              onPress={handleCycleBeat}
              accessibilityLabel={`Backing beat: ${activeBeatSpec.label}`}
            >
              <View
                style={[
                  styles.stagePillBtn,
                  activeBeat !== 'off' && styles.stagePillBtnActive,
                ]}
              >
                <StoryIcon
                  name="music"
                  size={isTablet ? 16 : 14}
                  color={activeBeat !== 'off' ? '#FFFDF5' : COLORS.woodDark}
                />
                <Text
                  style={[
                    styles.stagePillText,
                    activeBeat !== 'off' && { color: '#FFFDF5' },
                  ]}
                >
                  Beat: {activeBeatSpec.label}
                </Text>
                {activeBeat !== 'off' && (
                  <View
                    style={[
                      styles.beatPulseDot,
                      { opacity: beatStep % 2 === 0 ? 1 : 0.35 },
                    ]}
                  />
                )}
              </View>
            </TactileButton>

            <TactileButton
              onPress={handleDanceParty}
              accessibilityLabel="Start Zoo Band Dance Party"
            >
              <View style={[styles.stagePillBtn, styles.partyBtn]}>
                <StoryIcon name="sparkle" size={isTablet ? 16 : 14} />
                <Text style={styles.stagePillText}>Dance Party!</Text>
              </View>
            </TactileButton>
          </View>

          {/* Living Zoo Bandmates + Whit Band Leader */}
          <View style={styles.bandRow}>
            <StageBandmate
              animal={STAGE_BANDMATES[0].animal}
              size={animalStageSize}
              isSpotlight={activeInstrumentTab.bandmate === STAGE_BANDMATES[0].animal}
              bounceTick={bandmateTicks[STAGE_BANDMATES[0].animal] || 0}
              partyActive={partyActive}
              onTap={() => handleTapBandmate(STAGE_BANDMATES[0])}
            />
            <StageBandmate
              animal={STAGE_BANDMATES[1].animal}
              size={animalStageSize}
              isSpotlight={activeInstrumentTab.bandmate === STAGE_BANDMATES[1].animal}
              bounceTick={bandmateTicks[STAGE_BANDMATES[1].animal] || 0}
              partyActive={partyActive}
              onTap={() => handleTapBandmate(STAGE_BANDMATES[1])}
            />
            <View style={{ marginHorizontal: isTablet ? 6 : 2 }}>
              <WhitMascot
                mood={whitMood}
                size={whitStageSize}
                interactive
                onPress={handleDanceParty}
              />
            </View>
            <StageBandmate
              animal={STAGE_BANDMATES[2].animal}
              size={animalStageSize}
              isSpotlight={activeInstrumentTab.bandmate === STAGE_BANDMATES[2].animal}
              bounceTick={bandmateTicks[STAGE_BANDMATES[2].animal] || 0}
              partyActive={partyActive}
              onTap={() => handleTapBandmate(STAGE_BANDMATES[2])}
            />
            <StageBandmate
              animal={STAGE_BANDMATES[3].animal}
              size={animalStageSize}
              isSpotlight={activeInstrumentTab.bandmate === STAGE_BANDMATES[3].animal}
              bounceTick={bandmateTicks[STAGE_BANDMATES[3].animal] || 0}
              partyActive={partyActive}
              onTap={() => handleTapBandmate(STAGE_BANDMATES[3])}
            />
          </View>

          {/* Warm Wooden Bandstand Floor */}
          <View style={styles.stageFloor} pointerEvents="none" />

          {/* Floating Musical Notes */}
          {floatingNotes.map((n) => (
            <FloatingStageNote key={n.id} note={n} onDone={removeNote} />
          ))}

          {/* Non-blocking Star Earned Toast (positioned cleanly at top-center above Whit) */}
          {starToastVisible && (
            <View style={styles.starToast} pointerEvents="none">
              <StarIcon size={18} filled />
              <Text style={styles.starToastText}>+1 Star! Band Superstar!</Text>
            </View>
          )}
        </View>

        {/* Middle Instrument Picker Bar: All 6 Playable Instruments Always Visible (3x2 on phone, 1 row on tablet!) */}
        <View
          style={[
            styles.instrumentDock,
            isTablet ? styles.instrumentDockTablet : styles.instrumentDockPhone,
          ]}
        >
          {INSTRUMENTS.map((tab) => {
            const active = instrument === tab.id;
            return (
              <TactileButton
                key={tab.id}
                onPress={() => handleSelectInstrument(tab)}
                accessibilityLabel={`Switch to ${tab.label}`}
                style={!isTablet ? styles.instrumentTabPhoneWrap : undefined}
              >
                <View
                  style={[
                    styles.instrumentTab,
                    isTablet ? styles.instrumentTabTablet : styles.instrumentTabPhone,
                    {
                      backgroundColor: active ? tab.activeBg : tab.bg,
                      borderColor: tab.border,
                      borderBottomWidth: active ? 6 : 4,
                    },
                  ]}
                >
                  <InstrumentIconSvg
                    id={tab.id}
                    size={isTablet ? 34 : 22}
                  />
                  <Text
                    style={[
                      styles.instrumentTabText,
                      isTablet ? { fontSize: 15 } : { fontSize: 12 },
                    ]}
                    numberOfLines={1}
                  >
                    {tab.label}
                  </Text>
                </View>
              </TactileButton>
            );
          })}
        </View>

        {/* Lower Big Tactile Playable Instrument Deck (tap or drag/strum across keys & strings!) */}
        <View
          ref={deckViewRef}
          nativeID={DECK_CONTAINER_ID}
          style={[styles.deckArea, WEB_DECK_SURFACE_STYLE]}
        >
          {renderActiveDeck()}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    width: '100%',
  },
  content: {
    flex: 1,
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
    paddingHorizontal: 12,
    paddingBottom: 12,
    gap: 8,
  },
  contentTablet: {
    maxWidth: 900,
    paddingHorizontal: 22,
    paddingBottom: 18,
    gap: 12,
  },
  contentLandscape: {
    maxWidth: 1080,
  },
  stageCard: {
    backgroundColor: 'rgba(255, 250, 236, 0.9)',
    borderRadius: 26,
    borderWidth: 3,
    borderColor: COLORS.woodBorder,
    borderBottomWidth: 6,
    paddingTop: 6,
    paddingHorizontal: 10,
    paddingBottom: 0,
    overflow: 'hidden',
    position: 'relative',
  },
  stageCardTablet: {
    borderRadius: 30,
    paddingHorizontal: 18,
  },
  buntingRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginHorizontal: -6,
    marginBottom: 4,
    opacity: 0.92,
  },
  stageControlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    zIndex: 10,
    marginBottom: 2,
  },
  stagePillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.cream,
    borderWidth: 2.5,
    borderColor: COLORS.woodBorder,
    borderBottomWidth: 4,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  stagePillBtnActive: {
    backgroundColor: '#489A4B',
    borderColor: '#2B642E',
  },
  partyBtn: {
    backgroundColor: '#FFF0B8',
    borderColor: '#C48A1D',
  },
  stagePillText: {
    fontSize: 13,
    fontWeight: '900',
    color: COLORS.woodDark,
  },
  beatPulseDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: '#FFE875',
  },
  bandRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-evenly',
    paddingTop: 2,
    paddingBottom: 6,
    zIndex: 5,
  },
  bandmateWrap: {
    alignItems: 'center',
    justifyContent: 'flex-end',
    position: 'relative',
  },
  bandmateBurst: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stageFloor: {
    height: 14,
    marginHorizontal: -18,
    backgroundColor: '#C98A4B',
    borderTopWidth: 3,
    borderTopColor: '#8C5B32',
  },
  starToast: {
    position: 'absolute',
    top: 20,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FFF5CC',
    borderWidth: 2.5,
    borderColor: '#D4941A',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 4,
    zIndex: 30,
  },
  starToastText: {
    fontSize: 13,
    fontWeight: '900',
    color: COLORS.woodDark,
  },
  instrumentDock: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  instrumentDockPhone: {
    flexWrap: 'wrap',
    gap: 6,
  },
  instrumentDockTablet: {
    gap: 12,
  },
  instrumentTabPhoneWrap: {
    width: '31.5%',
    flexGrow: 1,
  },
  instrumentTab: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 16,
    borderWidth: 2.5,
  },
  instrumentTabPhone: {
    paddingHorizontal: 6,
    paddingVertical: 6,
    borderRadius: 15,
    gap: 4,
  },
  instrumentTabTablet: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 22,
    gap: 8,
  },
  instrumentTabText: {
    fontSize: 13,
    fontWeight: '900',
    color: COLORS.woodDark,
  },
  deckArea: {
    flex: 1,
    minHeight: 190,
  },
  /* Piano */
  pianoCabinet: {
    flex: 1,
    backgroundColor: '#7C4D2B',
    borderRadius: 24,
    borderWidth: 3.5,
    borderColor: '#4A2B14',
    borderBottomWidth: 7,
    padding: 8,
  },
  pianoCabinetTablet: {
    borderRadius: 28,
    padding: 12,
  },
  pianoKeysWrap: {
    flex: 1,
    position: 'relative',
  },
  pianoWhiteRow: {
    flex: 1,
    flexDirection: 'row',
    gap: 4,
  },
  pianoWhiteKey: {
    flex: 1,
    backgroundColor: '#FFFDF7',
    borderRadius: 12,
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
    borderWidth: 2,
    borderColor: '#C5B097',
    borderBottomWidth: 7,
    borderBottomColor: '#B59B7D',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: 12,
  },
  pianoColorDot: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(74,53,37,0.28)',
  },
  pianoKeyLabel: {
    fontSize: 13,
    fontWeight: '900',
    color: '#FFFDF5',
  },
  pianoBlackOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '54%',
  },
  pianoBlackKey: {
    position: 'absolute',
    top: 0,
    width: '7.2%',
    height: '100%',
    backgroundColor: '#3B2A1E',
    borderBottomLeftRadius: 10,
    borderBottomRightRadius: 10,
    borderWidth: 2,
    borderColor: '#23170F',
    borderBottomWidth: 6,
  },
  /* Drums & Silly Toys Pad Grid (2x3 on phone, 3x2 on tablet) */
  padGrid: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    alignContent: 'stretch',
  },
  padGridTablet: {
    gap: 12,
  },
  instrumentPad: {
    flexGrow: 1,
    borderRadius: 22,
    borderWidth: 3,
    borderBottomWidth: 7,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 6,
  },
  instrumentPadPhone: {
    width: '47%',
    minHeight: 88,
  },
  instrumentPadTablet: {
    width: '31.5%',
    borderRadius: 26,
    minHeight: 118,
  },
  padLabel: {
    fontSize: 13.5,
    fontWeight: '900',
    color: COLORS.woodDark,
  },
  /* Guitar */
  guitarBody: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E5A35A',
    borderRadius: 26,
    borderWidth: 3.5,
    borderColor: '#8C5220',
    borderBottomWidth: 7,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 10,
    position: 'relative',
    overflow: 'hidden',
  },
  guitarBodyTablet: {
    borderRadius: 30,
    paddingHorizontal: 20,
    paddingVertical: 14,
    gap: 16,
  },
  guitarSoundhole: {
    position: 'absolute',
    left: '34%',
    width: 132,
    height: 132,
    borderRadius: 66,
    backgroundColor: '#4A2B14',
    alignItems: 'center',
    justifyContent: 'center',
  },
  guitarSoundholeRing: {
    width: 152,
    height: 152,
    borderRadius: 76,
    borderWidth: 5,
    borderColor: '#FFF0C2',
    opacity: 0.72,
  },
  guitarStringsCol: {
    flex: 1,
    height: '100%',
    justifyContent: 'space-between',
    zIndex: 5,
  },
  guitarStringRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 4,
    borderRadius: 12,
  },
  guitarStringRowActive: {
    backgroundColor: 'rgba(255, 249, 214, 0.24)',
  },
  guitarPegBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2.2,
    borderColor: INK,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guitarPegText: {
    fontSize: 13,
    fontWeight: '900',
    color: '#FFFDF5',
  },
  guitarStringLine: {
    flex: 1,
    borderRadius: 99,
    borderWidth: 1,
    borderColor: 'rgba(74,53,37,0.35)',
  },
  guitarStringLineActive: {
    borderColor: '#FFF5B8',
    shadowColor: '#FFF5B8',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 6,
  },
  strumBtn: {
    width: 84,
    height: '82%',
    minHeight: 110,
    backgroundColor: '#FFF5D1',
    borderRadius: 22,
    borderWidth: 3,
    borderColor: '#A8621E',
    borderBottomWidth: 7,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  strumBtnTablet: {
    width: 116,
    borderRadius: 26,
  },
  strumBtnText: {
    fontSize: 14.5,
    fontWeight: '900',
    color: COLORS.woodDark,
  },
  /* Trumpet */
  trumpetDeck: {
    flex: 1,
    backgroundColor: '#FFF5D4',
    borderRadius: 26,
    borderWidth: 3.5,
    borderColor: '#B8841A',
    borderBottomWidth: 7,
    padding: 12,
    justifyContent: 'space-between',
    gap: 10,
  },
  trumpetDeckTablet: {
    borderRadius: 30,
    padding: 18,
  },
  trumpetHornBanner: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  trumpetRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  trumpetValveBtn: {
    flex: 1,
    height: '92%',
    maxHeight: 118,
    minHeight: 74,
    borderRadius: 24,
    borderWidth: 3,
    borderBottomWidth: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  trumpetValveBtnTablet: {
    borderRadius: 30,
    maxHeight: 138,
  },
  trumpetValveInner: {
    width: '72%',
    aspectRatio: 1,
    maxWidth: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(255,255,255,0.28)',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  trumpetValveText: {
    fontSize: 20,
    fontWeight: '900',
    color: '#FFFDF5',
  },
  /* Marimba */
  marimbaFrame: {
    flex: 1,
    backgroundColor: '#FFF6E2',
    borderRadius: 26,
    borderWidth: 3.5,
    borderColor: '#8C5B32',
    borderBottomWidth: 7,
    paddingHorizontal: 10,
    paddingVertical: 12,
    position: 'relative',
    justifyContent: 'center',
  },
  marimbaFrameTablet: {
    borderRadius: 30,
    paddingHorizontal: 18,
    paddingVertical: 16,
  },
  marimbaRailTop: {
    position: 'absolute',
    left: 10,
    right: 10,
    top: '28%',
    height: 10,
    borderRadius: 5,
    backgroundColor: '#B87E46',
    borderWidth: 2,
    borderColor: '#7A4A22',
  },
  marimbaRailBottom: {
    position: 'absolute',
    left: 10,
    right: 10,
    bottom: '28%',
    height: 10,
    borderRadius: 5,
    backgroundColor: '#B87E46',
    borderWidth: 2,
    borderColor: '#7A4A22',
  },
  marimbaBarsRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    zIndex: 5,
  },
  marimbaBar: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 2.8,
    borderBottomWidth: 7,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  marimbaPeg: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#FFF7DF',
    borderWidth: 2,
    borderColor: 'rgba(74,53,37,0.45)',
  },
  marimbaLabel: {
    fontSize: 15,
    fontWeight: '900',
    color: '#FFFDF5',
  },
});
