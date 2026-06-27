import React from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';

interface MenuRowProps {
  icon:          string | React.ReactNode;
  label:         string;
  sublabel?:     string;
  value?:        string;
  onPress?:      () => void;
  rightElement?: React.ReactNode;
  danger?:       boolean;
  loading?:      boolean;
}

export const MenuRow: React.FC<MenuRowProps> = ({
  icon, label, sublabel, value, onPress, rightElement, danger = false, loading = false,
}) => {
  let right: React.ReactNode = null;
  if (loading) {
    right = <ActivityIndicator size="small" color={danger ? colors.red : colors.cyan} />;
  } else if (value) {
    right = <Text style={styles.value}>{value}</Text>;
  } else if (rightElement) {
    right = rightElement;
  } else if (onPress) {
    right = <Text style={[styles.chevron, danger && styles.chevronDanger]}>›</Text>;
  }

  return (
    <TouchableOpacity
      style={styles.row}
      onPress={onPress}
      activeOpacity={onPress ? 0.7 : 1}
      disabled={loading || !onPress}
    >
      <View style={[styles.iconBox, danger && styles.iconBoxDanger]}>
        {typeof icon === 'string'
          ? <Text style={styles.icon}>{icon}</Text>
          : icon
        }
      </View>
      <View style={styles.info}>
        <Text style={[styles.label, danger && styles.labelDanger]}>{label}</Text>
        {sublabel && <Text style={styles.sublabel}>{sublabel}</Text>}
      </View>
      {right}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  row:            { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md, paddingHorizontal: spacing.lg },
  iconBox:        { width: 36, height: 36, borderRadius: 10, backgroundColor: colors.border, justifyContent: 'center', alignItems: 'center' },
  iconBoxDanger:  { backgroundColor: colors.redDim },
  icon:           { fontSize: 17 },
  info:           { flex: 1 },
  label:          { ...typography.body, color: colors.t1 },
  labelDanger:    { color: colors.red },
  sublabel:       { ...typography.caption, color: colors.t2, marginTop: 2 },
  value:          { ...typography.body, color: colors.t2 },
  chevron:        { fontSize: 20, color: colors.t3 },
  chevronDanger:  { color: colors.red },
});
