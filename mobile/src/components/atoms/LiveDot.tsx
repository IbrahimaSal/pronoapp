import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet } from 'react-native';
import { colors } from '../../theme/colors';

interface LiveDotProps {
  size?: number;
  color?: string;
}

export const LiveDot: React.FC<LiveDotProps> = ({ size = 6, color = colors.red }) => {
  const opacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.3, duration: 600, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 1,   duration: 600, useNativeDriver: true }),
      ])
    ).start();
  }, [opacity]);

  return (
    <Animated.View
      style={[styles.dot, { width: size, height: size, borderRadius: size / 2, backgroundColor: color, opacity }]}
    />
  );
};

const styles = StyleSheet.create({
  dot: { flexShrink: 0 },
});
