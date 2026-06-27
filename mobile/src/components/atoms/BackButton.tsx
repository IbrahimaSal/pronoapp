import React from 'react';
import { StyleSheet, TouchableOpacity, View, ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { colors } from '../../theme/colors';
import { radius } from '../../theme/spacing';

interface BackButtonProps {
  onPress: () => void;
  style?: ViewStyle;
  invisible?: boolean;
}

export const BackButton: React.FC<BackButtonProps> = ({ onPress, style, invisible = false }) => {
  if (invisible) {
    return <View style={[styles.container, styles.invisible, style]} />;
  }
  return (
    <TouchableOpacity
      style={[styles.container, style]}
      onPress={onPress}
      activeOpacity={0.7}
      hitSlop={{ top: 8, left: 8, bottom: 8, right: 8 }}
    >
      <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
        <Path
          d="M15 18l-6-6 6-6"
          stroke={colors.t1}
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    backgroundColor: colors.s3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  invisible: {
    backgroundColor: 'transparent',
  },
});
