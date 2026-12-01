import React from 'react';
import Svg, { Polygon, Rect } from 'react-native-svg';
import { colors } from '../../theme/colors';

// Geometry shared with scripts/brand/generate-brand-assets.py (launcher icon, store assets).
const LETTER_M = '16,74 16,40 26,40 35,56 44,40 54,40 54,74 45,74 45,55 37,69 33,69 25,55 25,74';
const LETTER_F = '61,40 84,40 84,48 70,48 70,54 80,54 80,62 70,62 70,74 61,74';
const SPARK = '79,9 82.64,18.36 92,22 82.64,25.64 79,35 75.36,25.64 66,22 75.36,18.36';

interface LogoProps {
  size?: number;
}

export const Logo: React.FC<LogoProps> = ({ size = 72 }) => (
  <Svg width={size} height={size} viewBox="0 0 100 100">
    <Rect x={3} y={3} width={94} height={94} rx={22} fill={colors.s1} stroke={colors.cyan} strokeWidth={3} />
    <Polygon points={LETTER_M} fill={colors.cyan} />
    <Polygon points={LETTER_F} fill={colors.cyan} />
    <Polygon points={SPARK} fill={colors.gold} />
  </Svg>
);
