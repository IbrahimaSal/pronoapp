import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../../theme/colors';
import { radius, spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import type { BreakdownEntry } from '@matchflair/shared-types/prediction.types';

interface RuleRowProps {
  entry: BreakdownEntry;
}

export const RuleRow: React.FC<RuleRowProps> = ({ entry }) => (
  <View style={[styles.row, entry.satisfied && styles.rowSatisfied]}>
    <Text style={styles.icon}>{entry.satisfied ? '✅' : '❌'}</Text>
    <Text style={styles.label} numberOfLines={2}>{entry.label}</Text>
    <Text style={[styles.points, entry.satisfied && styles.pointsGreen]}>
      {entry.satisfied && entry.points > 0 ? `+${entry.points} pts` : `${entry.points} pts`}
    </Text>
  </View>
);

const styles = StyleSheet.create({
  row:          { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.sm, borderRadius: radius.sm, paddingHorizontal: spacing.sm },
  rowSatisfied: { backgroundColor: colors.greenDim },
  icon:         { fontSize: 14 },
  label:        { ...typography.body, color: colors.t1, flex: 1 },
  points:       { ...typography.mono, color: colors.t2 },
  pointsGreen:  { color: colors.green },
});
