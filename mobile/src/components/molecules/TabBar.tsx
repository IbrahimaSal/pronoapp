import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors } from '../../theme/colors';
import { radius, spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';

interface Tab {
  key:   string;
  label: string;
}

interface TabBarProps {
  tabs:        Tab[];
  activeTab:   string;
  onTabChange: (key: string) => void;
  variant?:    'pills' | 'underline';
}

export const TabBar: React.FC<TabBarProps> = ({
  tabs, activeTab, onTabChange, variant = 'underline',
}) => {
  if (variant === 'pills') {
    return (
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.pillsScroll} contentContainerStyle={styles.pillsContent}>
        {tabs.map(tab => {
          const active = tab.key === activeTab;
          return (
            <TouchableOpacity
              key={tab.key}
              style={[styles.pill, active && styles.pillActive]}
              onPress={() => onTabChange(tab.key)}
              activeOpacity={0.75}
            >
              <Text style={[styles.pillLabel, active && styles.pillLabelActive]}>{tab.label}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    );
  }

  return (
    <View style={styles.underlineContainer}>
      {tabs.map(tab => {
        const active = tab.key === activeTab;
        return (
          <TouchableOpacity
            key={tab.key}
            style={[styles.underlineTab, active && styles.underlineTabActive]}
            onPress={() => onTabChange(tab.key)}
            activeOpacity={0.75}
          >
            <Text style={[styles.underlineLabel, active && styles.underlineLabelActive]}>{tab.label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  pillsScroll:          { flexGrow: 0 },
  pillsContent:         { flexDirection: 'row', gap: spacing.sm, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  pill:                 { paddingVertical: spacing.xs, paddingHorizontal: spacing.md, borderRadius: radius.full, backgroundColor: colors.s3, borderWidth: 1, borderColor: colors.borderL },
  pillActive:           { backgroundColor: colors.cyanDim, borderColor: colors.cyan },
  pillLabel:            { ...typography.caption, color: colors.t2, fontWeight: '600' },
  pillLabelActive:      { color: colors.cyan },

  underlineContainer:   { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: colors.border },
  underlineTab:         { flex: 1, alignItems: 'center', paddingVertical: spacing.sm, borderBottomWidth: 2, borderBottomColor: 'transparent' },
  underlineTabActive:   { borderBottomColor: colors.cyan },
  underlineLabel:       { ...typography.body, color: colors.t2, fontWeight: '600' },
  underlineLabelActive: { color: colors.cyan },
});
