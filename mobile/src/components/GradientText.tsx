import React from 'react';
import { TextStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Stop, Text as SvgText } from 'react-native-svg';

interface GradientTextProps {
  children: string;
  colors?: string[];
  style?: TextStyle;
}

export const GradientText: React.FC<GradientTextProps> = ({
  children,
  colors = ['#00D9FF', '#D946EF'], // Bleu néon → Magenta
  style,
}) => {
  const fontSize = (style as any)?.fontSize || 16;
  const fontWeight = (style as any)?.fontWeight || 'normal';

  return (
    <Svg height={fontSize * 1.5} width="100%">
      <Defs>
        <LinearGradient id="textGradient" x1="0%" y1="0%" x2="100%" y2="0%">
          <Stop offset="0%" stopColor={colors[0]} stopOpacity="1" />
          <Stop offset="100%" stopColor={colors[1]} stopOpacity="1" />
        </LinearGradient>
      </Defs>
      <SvgText
        fill="url(#textGradient)"
        fontSize={fontSize}
        fontWeight={fontWeight}
        x="0"
        y={fontSize}
      >
        {children}
      </SvgText>
    </Svg>
  );
};
