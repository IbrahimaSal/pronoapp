import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';

export type AvatarSize = 'sm' | 'md' | 'lg';
export type AvatarColor = 'cyan' | 'orange' | 'purple' | 'green' | 'pink';

const SIZE = { sm: 24, md: 32, lg: 46 } as const;
const FONT = { sm: 9, md: 11, lg: 15 } as const;
const GRADIENT: Record<AvatarColor, string> = {
  cyan:   colors.cyan,
  orange: colors.orange,
  purple: colors.purple,
  green:  colors.green,
  pink:   '#f472b6',
};

interface AvatarProps {
  initials: string;
  size?: AvatarSize;
  color?: AvatarColor;
}

export const Avatar: React.FC<AvatarProps> = ({ initials, size = 'md', color = 'cyan' }) => {
  const dim = SIZE[size];
  return (
    <View style={[styles.base, { width: dim, height: dim, borderRadius: dim / 2, backgroundColor: GRADIENT[color] }]}>
      <Text style={[styles.text, { fontSize: FONT[size] }]}>{initials.slice(0, 2).toUpperCase()}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  base:  { alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  text:  { ...typography.label, color: colors.bg, fontWeight: '800' },
});
