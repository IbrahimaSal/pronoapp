import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors } from '../../theme/colors';
import { radius, spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';

interface Option {
  value: string;
  label: string;
}

interface SelectGroupProps {
  options:  Option[];
  value:    string | null;
  onChange: (value: string) => void;
}

export const SelectGroup: React.FC<SelectGroupProps> = ({ options, value, onChange }) => (
  <View style={styles.container}>
    {options.map(opt => {
      const active = opt.value === value;
      return (
        <TouchableOpacity
          key={opt.value}
          style={[styles.option, active && styles.optionActive]}
          onPress={() => onChange(opt.value)}
          activeOpacity={0.75}
        >
          <Text style={[styles.label, active && styles.labelActive]}>{opt.label}</Text>
        </TouchableOpacity>
      );
    })}
  </View>
);

const styles = StyleSheet.create({
  container:   { flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' },
  option:      { paddingVertical: spacing.sm, paddingHorizontal: spacing.md, borderRadius: radius.full, backgroundColor: colors.s3, borderWidth: 1, borderColor: colors.borderL },
  optionActive:{ backgroundColor: colors.cyanDim, borderColor: colors.cyan },
  label:       { ...typography.body, color: colors.t2, fontWeight: '600' },
  labelActive: { color: colors.cyan },
});
