import React from 'react';
import { View, TextStyle, StyleSheet } from 'react-native';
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
  const textAlign = (style as any)?.textAlign || 'left';
  const marginBottom = (style as any)?.marginBottom || 0;

  // Déterminer l'ancrage et la position x basés sur textAlign
  let textAnchor: 'start' | 'middle' | 'end' = 'start';
  let containerAlign: 'flex-start' | 'center' | 'flex-end' = 'flex-start';

  if (textAlign === 'center') {
    textAnchor = 'middle';
    containerAlign = 'center';
  } else if (textAlign === 'right') {
    textAnchor = 'end';
    containerAlign = 'flex-end';
  }

  // Calculer une largeur approximative basée sur la longueur du texte
  const estimatedWidth = children.length * fontSize * 0.6;

  return (
    <View style={[styles.container, { alignItems: containerAlign, marginBottom }]}>
      <Svg
        height={fontSize * 1.5}
        width={estimatedWidth}
      >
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
          x={textAnchor === 'middle' ? estimatedWidth / 2 : textAnchor === 'end' ? estimatedWidth : 0}
          y={fontSize}
          textAnchor={textAnchor}
        >
          {children}
        </SvgText>
      </Svg>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
});
