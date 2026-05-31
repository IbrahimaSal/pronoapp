import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../../theme/colors';
import { radius, spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import { LiveDot } from './LiveDot';

export type BadgeVariant =
  | 'live' | 'finished' | 'scheduled'
  | 'won' | 'lost' | 'pending'
  | 'break' | 'set' | 'match'
  | 'football' | 'basketball' | 'tennis'
  | 'custom';

const VARIANT_STYLES: Record<BadgeVariant, { bg: string; text: string; border: string }> = {
  live:       { bg: colors.redDim,    text: colors.red,    border: colors.redBorder },
  finished:   { bg: colors.s3,        text: colors.t2,     border: colors.borderL },
  scheduled:  { bg: colors.s3,        text: colors.t3,     border: colors.borderL },
  won:        { bg: colors.greenDim,  text: colors.green,  border: colors.greenBorder },
  lost:       { bg: colors.redDim,    text: colors.red,    border: colors.redBorder },
  pending:    { bg: colors.orangeDim, text: colors.orange, border: colors.orangeBorder },
  break:      { bg: colors.orangeDim, text: colors.orange, border: colors.orangeBorder },
  set:        { bg: 'rgba(251,191,36,0.12)', text: colors.gold, border: 'rgba(251,191,36,0.3)' },
  match:      { bg: colors.redDim,    text: colors.red,    border: colors.redBorder },
  football:   { bg: colors.blueDim,   text: colors.blue,   border: colors.blueBorder },
  basketball: { bg: colors.orangeDim, text: colors.orange, border: colors.orangeBorder },
  tennis:     { bg: colors.greenDim,  text: colors.green,  border: colors.greenBorder },
  custom:     { bg: colors.s3,        text: colors.t2,     border: colors.borderL },
};

interface BadgeProps {
  label: string;
  variant?: BadgeVariant;
  dot?: boolean;
  color?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  label,
  variant = 'custom',
  dot = false,
  color,
}) => {
  const v = VARIANT_STYLES[variant];
  const textColor = color ?? v.text;
  return (
    <View style={[styles.base, { backgroundColor: v.bg, borderColor: v.border }]}>
      {dot && <LiveDot />}
      <Text style={[styles.label, { color: textColor }]}>{label}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.xs,
    paddingVertical: 2, paddingHorizontal: spacing.sm,
    borderRadius: radius.full, borderWidth: 1,
  },
  label: { ...typography.label },
});
