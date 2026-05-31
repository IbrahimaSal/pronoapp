import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';

interface MenuRowProps {
  icon:          string;
  label:         string;
  sublabel?:     string;
  value?:        string;
  onPress?:      () => void;
  rightElement?: React.ReactNode;
}

export const MenuRow: React.FC<MenuRowProps> = ({
  icon, label, sublabel, value, onPress, rightElement,
}) => (
  <TouchableOpacity
    style={styles.row}
    onPress={onPress}
    activeOpacity={onPress ? 0.7 : 1}
    disabled={!onPress}
  >
    <Text style={styles.icon}>{icon}</Text>
    <View style={styles.info}>
      <Text style={styles.label}>{label}</Text>
      {sublabel && <Text style={styles.sublabel}>{sublabel}</Text>}
    </View>
    {value && <Text style={styles.value}>{value}</Text>}
    {rightElement ?? (onPress && <Text style={styles.chevron}>›</Text>)}
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  row:     { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  icon:    { fontSize: 20, width: 28, textAlign: 'center' },
  info:    { flex: 1 },
  label:   { ...typography.body, color: colors.t1 },
  sublabel:{ ...typography.caption, color: colors.t2, marginTop: 2 },
  value:   { ...typography.body, color: colors.t2 },
  chevron: { fontSize: 20, color: colors.t3 },
});
