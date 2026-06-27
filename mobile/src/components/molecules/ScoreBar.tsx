import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../../theme/colors';
import { radius, spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';

interface ScoreBarProps {
  homeValue:   number;
  awayValue:   number;
  label:       string;
  homeColor?:  string;
  awayColor?:  string;
}

export const ScoreBar: React.FC<ScoreBarProps> = ({
  homeValue, awayValue, label, homeColor = colors.cyan, awayColor = colors.purple,
}) => {
  const total = homeValue + awayValue || 1;
  const homePct = homeValue / total;
  const awayPct = awayValue / total;

  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <Text style={[styles.value, { color: homeColor }]}>{homeValue}</Text>
        <Text style={styles.label}>{label}</Text>
        <Text style={[styles.value, { color: awayColor }]}>{awayValue}</Text>
      </View>
      <View style={styles.track}>
        <View style={[styles.fill, { flex: homePct, backgroundColor: homeColor }]} />
        <View style={[styles.fill, { flex: awayPct, backgroundColor: awayColor }]} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { gap: spacing.xs, paddingVertical: spacing.xs },
  row:       { flexDirection: 'row', alignItems: 'center' },
  value:     { ...typography.mono, width: 40, textAlign: 'center' },
  label:     { ...typography.caption, color: colors.t2, flex: 1, textAlign: 'center' },
  track:     { flexDirection: 'row', height: 4, borderRadius: radius.full, overflow: 'hidden', backgroundColor: colors.s3 },
  fill:      {},
});
