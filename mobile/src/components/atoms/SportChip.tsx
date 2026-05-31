import React from 'react';
import { StyleSheet, Text, TouchableOpacity } from 'react-native';
import { colors } from '../../theme/colors';
import { radius, spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';

export type SportSlug = 'football' | 'basketball' | 'tennis' | 'all';

const SPORT_LABEL: Record<SportSlug, string> = {
  all:        'Tous',
  football:   '⚽ Football',
  basketball: '🏀 Basketball',
  tennis:     '🎾 Tennis',
};

const SPORT_COLORS: Record<SportSlug, { bg: string; text: string; border: string }> = {
  all:        { bg: colors.cyanDim,   text: colors.cyan,   border: colors.cyanBorder },
  football:   { bg: colors.blueDim,   text: colors.blue,   border: colors.blueBorder },
  basketball: { bg: colors.orangeDim, text: colors.orange, border: colors.orangeBorder },
  tennis:     { bg: colors.greenDim,  text: colors.green,  border: colors.greenBorder },
};

interface SportChipProps {
  sport: SportSlug;
  selected: boolean;
  onPress: () => void;
}

export const SportChip: React.FC<SportChipProps> = ({ sport, selected, onPress }) => {
  const c = SPORT_COLORS[sport];
  return (
    <TouchableOpacity
      style={[styles.base, selected ? { backgroundColor: c.bg, borderColor: c.border } : styles.inactive]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <Text style={[styles.label, { color: selected ? c.text : colors.t2 }]}>
        {SPORT_LABEL[sport]}
      </Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  base:     { paddingVertical: spacing.xs, paddingHorizontal: spacing.md, borderRadius: radius.full, borderWidth: 1 },
  inactive: { backgroundColor: colors.transparent, borderColor: colors.borderL },
  label:    { ...typography.label },
});
