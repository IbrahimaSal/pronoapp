import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { useAvatar } from '../../contexts/AvatarContext';

export type BottomNavRoute = 'Dashboard' | 'Leaderboard' | 'Results' | 'Profile';

interface BottomNavProps {
  activeRoute: BottomNavRoute;
  onNavigate: (route: BottomNavRoute) => void;
}

const TABS: { route: BottomNavRoute; icon: string; label: string }[] = [
  { route: 'Dashboard',   icon: '🏠', label: 'Accueil' },
  { route: 'Leaderboard', icon: '🏆', label: 'Class.' },
  { route: 'Results',     icon: '⚽', label: 'Compétitions' },
  { route: 'Profile',     icon: '👤', label: 'Profil' },
];

export const BottomNav: React.FC<BottomNavProps> = ({ activeRoute, onNavigate }) => {
  const insets = useSafeAreaInsets();
  const { avatarSource } = useAvatar();

  return (
    <View style={[styles.container, { paddingBottom: insets.bottom || spacing.xs }]}>
      {TABS.map(({ route, icon, label }) => {
        const isActive = route === activeRoute;
        const isProfile = route === 'Profile';

        return (
          <TouchableOpacity
            key={route}
            style={styles.tab}
            onPress={() => onNavigate(route)}
            activeOpacity={0.7}
          >
            <View style={styles.iconSlot}>
              {isProfile && avatarSource ? (
                <View style={[styles.avatarWrap, isActive && styles.avatarWrapActive]}>
                  <Image source={avatarSource} style={styles.avatarImg} />
                </View>
              ) : (
                <Text style={[styles.iconBase, isActive && styles.iconActive]}>{icon}</Text>
              )}
            </View>
            <Text style={[styles.labelBase, isActive && styles.labelActive]}>{label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container:       { flexDirection: 'row', backgroundColor: colors.s1, borderTopWidth: 1, borderTopColor: colors.border, paddingHorizontal: spacing.sm, paddingTop: spacing.sm },
  tab:             { flex: 1, alignItems: 'center', gap: spacing.xs },
  iconSlot:        { height: 28, alignItems: 'center', justifyContent: 'center' },
  iconBase:        { fontSize: 20, lineHeight: 28, color: colors.t3 },
  iconActive:      { color: colors.cyan },
  labelBase:       { fontSize: 10, fontWeight: '700', color: colors.t3 },
  labelActive:     { color: colors.cyan },
  avatarWrap:      { width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, borderColor: colors.t3, overflow: 'hidden' },
  avatarWrapActive:{ borderColor: colors.cyan },
  avatarImg:       { width: '100%', height: '100%' },
});
