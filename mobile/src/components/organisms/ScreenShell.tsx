import React from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';

interface ScreenShellProps {
  children:      React.ReactNode;
  title?:        string;
  onBack?:       () => void;
  rightAction?:  React.ReactNode;
  scrollable?:   boolean;
  noPadding?:    boolean;
  loading?:      boolean;
  bottomNav?:    React.ReactNode;
}

export const ScreenShell: React.FC<ScreenShellProps> = ({
  children, title, onBack, rightAction,
  scrollable = true, noPadding = false, loading = false, bottomNav,
}) => {
  const hasHeader = title != null || onBack != null || rightAction != null;
  const scrollContent = noPadding ? styles.scrollContentNoPad : styles.scrollContent;
  const nonScrollContent = noPadding ? styles.flex : styles.nonScrollContent;

  const content = loading ? (
    <View style={styles.loadingCenter}>
      <ActivityIndicator size="large" color={colors.cyan} />
    </View>
  ) : scrollable ? (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        style={styles.flex}
        contentContainerStyle={scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  ) : (
    <View style={nonScrollContent}>
      {children}
    </View>
  );

  const edges = bottomNav ? EDGES_WITH_NAV : EDGES_FULL;

  return (
    <SafeAreaView style={styles.safe} edges={edges}>
      {hasHeader && (
        <View style={styles.header}>
          {onBack ? (
            <TouchableOpacity style={styles.backBtn} onPress={onBack} activeOpacity={0.7} hitSlop={{ top: 8, left: 8, bottom: 8, right: 8 }}>
              <Text style={styles.backIcon}>‹</Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.headerSide} />
          )}
          {title != null && (
            <Text style={styles.title} numberOfLines={1}>{title}</Text>
          )}
          <View style={styles.headerSide}>
            {rightAction}
          </View>
        </View>
      )}
      {content}
      {bottomNav}
    </SafeAreaView>
  );
};

const EDGES_FULL     = ['top', 'bottom'] as const;
const EDGES_WITH_NAV = ['top', 'left', 'right'] as const;

const styles = StyleSheet.create({
  safe:              { flex: 1, backgroundColor: colors.bg },
  flex:              { flex: 1 },
  loadingCenter:     { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header:            { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border },
  backBtn:           { padding: spacing.xs },
  backIcon:          { fontSize: 28, color: colors.t1, lineHeight: 30 },
  title:             { ...typography.h2, color: colors.t1, flex: 1, textAlign: 'center' },
  headerSide:        { width: 40, alignItems: 'flex-end' },
  scrollContent:     { paddingHorizontal: spacing.md, paddingBottom: spacing.xxl },
  scrollContentNoPad:{ paddingBottom: spacing.xxl },
  nonScrollContent:  { flex: 1, paddingHorizontal: spacing.md },
});
