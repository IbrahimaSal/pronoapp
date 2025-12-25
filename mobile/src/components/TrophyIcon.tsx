import React from 'react';
import Svg, { Defs, RadialGradient, Stop, Path, Circle, G } from 'react-native-svg';

interface TrophyIconProps {
  size?: number;
  color?: string;
}

export const TrophyIcon: React.FC<TrophyIconProps> = ({
  size = 32,
  color = '#D946EF', // Magenta néon
}) => {
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32">
      <Defs>
        <RadialGradient id="glowTrophy" cx="50%" cy="50%" r="50%">
          <Stop offset="0%" stopColor={color} stopOpacity="0.4" />
          <Stop offset="100%" stopColor={color} stopOpacity="0" />
        </RadialGradient>
      </Defs>

      {/* Effet glow/halo */}
      <Circle cx="16" cy="16" r="14" fill="url(#glowTrophy)" />

      {/* Icône coupe */}
      <G>
        {/* Corps de la coupe */}
        <Path
          d="M10 8 L10 10 C10 13 11 15 13 16 L13 20 L11 20 L11 24 L21 24 L21 20 L19 20 L19 16 C21 15 22 13 22 10 L22 8 Z M12 10 L20 10 L20 11 C20 13 19 14 17 15 L15 15 C13 14 12 13 12 11 Z"
          fill={color}
          opacity="0.9"
          stroke={color}
          strokeWidth="1.5"
        />

        {/* Anses de la coupe */}
        <Path
          d="M9 8 L9 12 C9 13 9.5 13.5 10 13.5 M23 8 L23 12 C23 13 22.5 13.5 22 13.5"
          fill="none"
          stroke={color}
          strokeWidth="1.5"
          opacity="0.9"
        />
      </G>
    </Svg>
  );
};
