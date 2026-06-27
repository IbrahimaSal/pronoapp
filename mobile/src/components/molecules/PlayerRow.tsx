import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../../theme/colors';
import { radius, spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';

interface PlayerRowProps {
  number?:   string | number;
  name:      string;
  position?: string;
  side:      'home' | 'away';
}

export const PlayerRow: React.FC<PlayerRowProps> = ({ number, name, position, side }) => (
  <View style={[styles.row, side === 'away' && styles.rowAway]}>
    {number != null && <Text style={styles.number}>{number}</Text>}
    <Text style={styles.name} numberOfLines={1}>{name}</Text>
    {position && <Text style={styles.position}>{position}</Text>}
  </View>
);

const styles = StyleSheet.create({
  row:      { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xs },
  rowAway:  { flexDirection: 'row-reverse' },
  number:   { ...typography.monoSm, color: colors.t3, width: 20, textAlign: 'center', backgroundColor: colors.s3, borderRadius: radius.sm, paddingVertical: 2 },
  name:     { ...typography.body, color: colors.t1, flex: 1 },
  position: { ...typography.caption, color: colors.t2, backgroundColor: colors.s3, borderRadius: radius.sm, paddingHorizontal: spacing.xs, paddingVertical: 2 },
});
