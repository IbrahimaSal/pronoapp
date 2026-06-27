import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';

interface StatRowProps {
  label:            string;
  homeValue:        string | number;
  awayValue:        string | number;
  homeHighlighted?: boolean;
}

export const StatRow: React.FC<StatRowProps> = ({ label, homeValue, awayValue, homeHighlighted }) => (
  <View style={styles.row}>
    <Text style={[styles.value, homeHighlighted && styles.highlighted]}>{homeValue}</Text>
    <Text style={styles.label}>{label}</Text>
    <Text style={[styles.value, styles.valueRight, !homeHighlighted && styles.highlighted]}>{awayValue}</Text>
  </View>
);

const styles = StyleSheet.create({
  row:         { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xs },
  value:       { ...typography.mono, color: colors.t2, width: 48, textAlign: 'left' },
  valueRight:  { textAlign: 'right' },
  label:       { ...typography.caption, color: colors.t2, flex: 1, textAlign: 'center' },
  highlighted: { color: colors.cyan },
});
