import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, TouchableWithoutFeedback, View } from 'react-native';
import { colors } from '../../theme/colors';

interface ToggleSwitchProps {
  value: boolean;
  onValueChange: (v: boolean) => void;
  disabled?: boolean;
}

export const ToggleSwitch: React.FC<ToggleSwitchProps> = ({ value, onValueChange, disabled = false }) => {
  const pos = useRef(new Animated.Value(value ? 1 : 0)).current;

  useEffect(() => {
    Animated.timing(pos, { toValue: value ? 1 : 0, duration: 180, useNativeDriver: false }).start();
  }, [value, pos]);

  const translateX = pos.interpolate({ inputRange: [0, 1], outputRange: [2, 19] });
  const bgColor    = pos.interpolate({ inputRange: [0, 1], outputRange: [colors.s3, colors.cyanDim] });
  const knobColor  = pos.interpolate({ inputRange: [0, 1], outputRange: [colors.t3, colors.cyan] });

  return (
    <TouchableWithoutFeedback onPress={() => !disabled && onValueChange(!value)}>
      <Animated.View style={[styles.track, { backgroundColor: bgColor, borderColor: value ? colors.cyanBorder : colors.borderL, opacity: disabled ? 0.4 : 1 }]}>
        <Animated.View style={[styles.knob, { transform: [{ translateX }], backgroundColor: knobColor }]} />
      </Animated.View>
    </TouchableWithoutFeedback>
  );
};

const styles = StyleSheet.create({
  track: { width: 36, height: 19, borderRadius: 10, borderWidth: 1, justifyContent: 'center' },
  knob:  { width: 13, height: 13, borderRadius: 7, position: 'absolute' },
});
