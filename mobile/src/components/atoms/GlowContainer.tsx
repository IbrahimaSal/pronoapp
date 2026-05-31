import React, { useEffect, useRef } from 'react';
import { Animated, Platform, StyleSheet, ViewStyle, View } from 'react-native';

interface GlowContainerProps {
  children: React.ReactNode;
  glowColor: string;
  intensity?: number; // 1 à 5
  animated?: boolean;
  borderRadius?: number;
  style?: ViewStyle;
}

export const GlowContainer: React.FC<GlowContainerProps> = ({
  children,
  glowColor,
  intensity = 3,
  animated = false,
  borderRadius = 50,
  style,
}) => {
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (animated) {
      const pulse = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.15,
            duration: 1000,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 1000,
            useNativeDriver: true,
          }),
        ])
      );
      pulse.start();
      return () => pulse.stop();
    }
  }, [animated, pulseAnim]);

  const containerStyle: ViewStyle = {
    ...Platform.select({
      ios: {
        shadowColor: glowColor,
        shadowOffset: { width: 0, height: 0 },
        shadowRadius: intensity * 6,
        shadowOpacity: 0.8,
      },
      android: {
        // Sur Android, on utilise les couches de glow
      },
    }),
    ...style,
  };

  const WrapperComponent = animated ? Animated.View : View;

  return (
    <WrapperComponent
      style={[
        containerStyle,
        animated && {
          transform: [{ scale: pulseAnim }],
        },
      ]}
    >
      <View style={styles.container}>
        {/* Couches de glow pour créer l'effet (surtout pour Android) */}
        <View
          style={[
            styles.glowLayer,
            {
              backgroundColor: glowColor,
              opacity: 0.08,
              width: 50,
              height: 50,
              borderRadius: 25,
            },
          ]}
        />
        <View
          style={[
            styles.glowLayer,
            {
              backgroundColor: glowColor,
              opacity: 0.12,
              width: 40,
              height: 40,
              borderRadius: 20,
            },
          ]}
        />
        <View
          style={[
            styles.glowLayer,
            {
              backgroundColor: glowColor,
              opacity: 0.18,
              width: 34,
              height: 34,
              borderRadius: 17,
            },
          ]}
        />
        {/* Contenu */}
        <View style={styles.content}>{children}</View>
      </View>
    </WrapperComponent>
  );
};

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  glowLayer: {
    position: 'absolute',
  },
  content: {
    zIndex: 10,
  },
});
