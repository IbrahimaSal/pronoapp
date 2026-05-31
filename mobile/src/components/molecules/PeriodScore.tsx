import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../../theme/colors';
import { radius, spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';

interface Period {
  label:     string;
  homeScore: number;
  awayScore: number;
}

interface PeriodScoreProps {
  periods: Period[];
}

export const PeriodScore: React.FC<PeriodScoreProps> = ({ periods }) => (
  <View style={styles.container}>
    {periods.map((p, i) => (
      <View key={i} style={styles.cell}>
        <Text style={styles.label}>{p.label}</Text>
        <Text style={styles.score}>{p.homeScore}</Text>
        <Text style={styles.separator}>–</Text>
        <Text style={styles.score}>{p.awayScore}</Text>
      </View>
    ))}
  </View>
);

const styles = StyleSheet.create({
  container: { flexDirection: 'row', gap: spacing.xs, flexWrap: 'wrap' },
  cell:      { alignItems: 'center', backgroundColor: colors.s3, borderRadius: radius.sm, paddingVertical: spacing.xs, paddingHorizontal: spacing.sm, gap: 2, minWidth: 56 },
  label:     { ...typography.caption, color: colors.t3 },
  score:     { ...typography.mono, color: colors.t1 },
  separator: { ...typography.monoSm, color: colors.t3 },
});
