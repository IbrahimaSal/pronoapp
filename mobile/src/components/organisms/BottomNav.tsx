import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';

export type BottomNavRoute = 'Dashboard' | 'Leaderboard' | 'Live' | 'Results' | 'Profile';

interface BottomNavProps {
  activeRoute: BottomNavRoute;
  onNavigate: (route: BottomNavRoute) => void;
}

const TABS: { route: BottomNavRoute; icon: string; label: string; isLive?: true }[] = [
  { route: 'Dashboard',    icon: '🏠', label: 'Accueil' },
  { route: 'Leaderboard', icon: '🏆', label: 'Class.' },
  { route: 'Live',        icon: '●',  label: 'Live', isLive: true },
  { route: 'Results',     icon: '📊', label: 'Résultats' },
  { route: 'Profile',     icon: '👤', label: 'Profil' },
];

export const BottomNav: React.FC<BottomNavProps> = ({ activeRoute, onNavigate }) => {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.container, { paddingBottom: insets.bottom || spacing.xs }]}>
      {TABS.map(({ route, icon, label, isLive }) => {
        const isActive = route === activeRoute;
        const iconStyle  = isLive ? styles.iconLive  : isActive ? styles.iconActive  : undefined;
        const labelStyle = isLive ? styles.labelLive : isActive ? styles.labelActive : undefined;
        return (
          <TouchableOpacity
            key={route}
            style={styles.tab}
            onPress={() => onNavigate(route)}
            activeOpacity={0.7}
          >
            <Text style={[styles.iconBase, iconStyle]}>{icon}</Text>
            <Text style={[styles.labelBase, labelStyle]}>{label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container:   { flexDirection: 'row', backgroundColor: colors.s1, borderTopWidth: 1, borderTopColor: colors.border, paddingHorizontal: spacing.sm, paddingTop: spacing.sm },
  tab:         { flex: 1, alignItems: 'center', gap: spacing.xs },
  iconBase:    { fontSize: 20, color: colors.t3 },
  iconActive:  { color: colors.cyan },
  iconLive:    { fontSize: 12, color: colors.red },
  labelBase:   { fontSize: 10, fontWeight: '700', color: colors.t3 },
  labelActive: { color: colors.cyan },
  labelLive:   { color: colors.red },
});
