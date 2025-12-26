import React, { useMemo } from 'react';
import { View, ViewStyle, StyleSheet } from 'react-native';
import Svg, { Defs, LinearGradient as SvgLinearGradient, Stop, Rect, Filter, FeGaussianBlur, FeMerge, FeMergeNode } from 'react-native-svg';

interface GradientBorderProps {
  colors: string[];
  start?: { x: number; y: number };
  end?: { x: number; y: number };
  style?: ViewStyle;
  children: React.ReactNode;
  borderRadius?: number;
  borderWidth?: number;
  glowIntensity?: number;
}

export const GradientBorder: React.FC<GradientBorderProps> = ({
  colors,
  start = { x: 0, y: 0 },
  end = { x: 1, y: 1 },
  style,
  children,
  borderRadius = 16,
  borderWidth = 1.5,
  glowIntensity = 8,
}) => {
  const gradientId = useMemo(() => `grad-${Math.random().toString(36).substr(2, 5)}`, [colors]);
  const filterId = useMemo(() => `glow-${Math.random().toString(36).substr(2, 5)}`, [glowIntensity]);

  return (
    <View style={[styles.container, style]}>
      <Svg style={styles.svgAbsolute} width="100%" height="100%">
        <Defs>
          <SvgLinearGradient id={gradientId} x1={`${start.x * 100}%`} y1={`${start.y * 100}%`} x2={`${end.x * 100}%`} y2={`${end.y * 100}%`}>
            {colors.map((color, index) => (
              <Stop key={index} offset={`${(index / (colors.length - 1)) * 100}%`} stopColor={color} />
            ))}
          </SvgLinearGradient>
          <Filter id={filterId} x="-30%" y="-30%" width="160%" height="160%">
            <FeGaussianBlur in="SourceGraphic" stdDeviation={glowIntensity} result="blur" />
            <FeMerge>
              <FeMergeNode in="blur" />
              <FeMergeNode in="SourceGraphic" />
            </FeMerge>
          </Filter>
        </Defs>
        <Rect
          x="1"
          y="1"
          width="99%"
          height="99%"
          rx={borderRadius}
          ry={borderRadius}
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeWidth={borderWidth}
          filter={`url(#${filterId})`}
        />
      </Svg>
      <View style={styles.content}>{children}</View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { position: 'relative', overflow: 'visible' },
  svgAbsolute: { position: 'absolute', top: 0, left: 0, overflow: 'visible' },
  content: { zIndex: 1 },
});