import React from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { colors } from '../../theme/colors';
import { radius, spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';

interface ScoreControlProps {
  value:    number;
  onChange: (value: number) => void;
  label?:   string;
  min?:     number;
  max?:     number;
}

export const ScoreControl: React.FC<ScoreControlProps> = ({
  value, onChange, label, min = 0, max,
}) => {
  const isAtMin = value <= min;
  const isAtMax = max != null && value >= max;
  const decrement = () => { if (!isAtMin) onChange(value - 1); };
  const increment = () => { if (!isAtMax) onChange(value + 1); };

  return (
    <View style={styles.container}>
      {label && <Text style={styles.label}>{label}</Text>}
      <View style={styles.control}>
        <TouchableOpacity style={styles.btn} onPress={decrement} activeOpacity={0.7} disabled={isAtMin}>
          <Text style={[styles.btnText, isAtMin && styles.btnDisabled]}>−</Text>
        </TouchableOpacity>
        <TextInput
          style={styles.value}
          value={String(value)}
          keyboardType="numeric"
          onChangeText={t => {
            const n = parseInt(t, 10);
            if (!isNaN(n) && n >= min && (max == null || n <= max)) onChange(n);
          }}
          selectTextOnFocus
        />
        <TouchableOpacity style={styles.btn} onPress={increment} activeOpacity={0.7} disabled={isAtMax}>
          <Text style={[styles.btnText, isAtMax && styles.btnDisabled]}>+</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { alignItems: 'center', gap: spacing.xs },
  label:     { ...typography.caption, color: colors.t2 },
  control:   { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  btn:       { width: 36, height: 36, borderRadius: radius.md, backgroundColor: colors.s3, borderWidth: 1, borderColor: colors.borderL, alignItems: 'center', justifyContent: 'center' },
  btnText:   { ...typography.h2, color: colors.t1 },
  btnDisabled:{ color: colors.t3 },
  value:     { ...typography.h1, color: colors.cyan, minWidth: 48, textAlign: 'center', backgroundColor: colors.s2, borderRadius: radius.md, paddingVertical: spacing.xs, borderWidth: 1, borderColor: colors.borderL },
});
