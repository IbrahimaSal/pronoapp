import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { tokenStorage } from '../utils/tokenStorage';
import { authService } from '../services/auth.service';
import { googleAuthService } from '../services/googleAuth.service';
import { MenuRow } from '../components/molecules/MenuRow';
import { BottomNav } from '../components/organisms/BottomNav';
import { colors } from '../theme/colors';
import { spacing, radius } from '../theme/spacing';
import type { User } from '../types/auth.types';

const AVATAR_COLOR_KEY = '@pronoapp:avatarColor';

const AVATAR_COLORS: Record<string, string> = {
  cyan:   colors.cyan,
  purple: colors.purple,
  green:  colors.green,
  orange: colors.orange,
  pink:   '#f472b6',
  blue:   colors.blue,
};

type RootStackParamList = {
  AuthChoice: undefined;
  Profile: undefined;
  EditProfile: undefined;
  Dashboard: undefined;
  Leaderboard: undefined;
  MyLeagues: undefined;
  MyPredictions: undefined;
  Results: undefined;
  Live: undefined;
  AdminDashboard: undefined;
};

type ProfileNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Profile'>;

// ── Screen ─────────────────────────────────────────────────────────────────────

const ProfileScreen: React.FC = () => {
  const navigation = useNavigation<ProfileNavigationProp>();
  const [user, setUser] = useState<User | null>(null);
  const [avatarColor, setAvatarColor] = useState<string>(colors.cyan);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const loadProfile = useCallback(async () => {
    try {
      const userData = await tokenStorage.getUser();
      setUser(userData);
      const savedColor = await AsyncStorage.getItem(AVATAR_COLOR_KEY);
      if (savedColor && AVATAR_COLORS[savedColor]) {
        setAvatarColor(AVATAR_COLORS[savedColor]);
      }
    } catch {
      // keep current state
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  useFocusEffect(
    useCallback(() => {
      loadProfile();
    }, [loadProfile]),
  );

  const handleLogout = async () => {
    Alert.alert(
      'Déconnexion',
      'Voulez-vous vraiment vous déconnecter ?',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Déconnexion',
          style: 'destructive',
          onPress: async () => {
            try {
              setIsLoggingOut(true);
              await googleAuthService.signOut();
              await authService.logout();
              navigation.reset({ index: 0, routes: [{ name: 'AuthChoice' }] });
            } catch {
              Alert.alert('Erreur', 'Une erreur est survenue lors de la déconnexion');
            } finally {
              setIsLoggingOut(false);
            }
          },
        },
      ],
    );
  };

  const initials = user
    ? `${(user.firstName?.[0] ?? '').toUpperCase()}${(user.lastName?.[0] ?? '').toUpperCase()}`
    : '';

  const displayName = user
    ? `${user.firstName ?? ''} ${user.lastName ?? ''}`.trim() ||
      user.username ||
      user.email?.split('@')[0] ||
      ''
    : '';

  const memberSince = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
    : null;

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Header ─────────────────────────────────────────────────── */}
        <View style={styles.heroHeader}>
          <Text style={styles.headerLabel}>MON COMPTE</Text>
          <Text style={styles.headerTitle}>Profil</Text>
        </View>

        {/* ── Avatar card ────────────────────────────────────────────── */}
        <View style={styles.avatarCard}>
          {user ? (
            <>
              <View style={[styles.avatarCircle, { backgroundColor: avatarColor }]}>
                <Text style={styles.avatarInitials}>{initials || '👤'}</Text>
              </View>
              <Text style={styles.profileName}>{displayName}</Text>
              {user.username ? (
                <Text style={styles.profileUsername}>@{user.username}</Text>
              ) : null}
              <Text style={styles.profileEmail}>{user.email}</Text>
              {memberSince ? (
                <View style={styles.memberBadge}>
                  <Text style={styles.memberBadgeText}>Membre depuis {memberSince}</Text>
                </View>
              ) : null}
            </>
          ) : (
            <ActivityIndicator color={colors.cyan} size="large" />
          )}
        </View>

        {/* ── Activité ───────────────────────────────────────────────── */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Mon activité</Text>
          <View style={styles.menuCard}>
            <MenuRow
              icon="🎯"
              label="Mes Pronos"
              sublabel="Historique et détail des points"
              onPress={() => navigation.navigate('MyPredictions')}
            />
            <MenuRow
              icon="🏆"
              label="Mes Ligues"
              sublabel="Ligues et classements"
              onPress={() => navigation.navigate('MyLeagues')}
            />
            <MenuRow
              icon="🏅"
              label="Badges"
              sublabel="Mes accomplissements et progression"
              onPress={() => navigation.navigate('Badges')}
            />
          </View>
        </View>

        {/* ── Paramètres ─────────────────────────────────────────────── */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Paramètres</Text>
          <View style={styles.menuCard}>
            <MenuRow icon="🔔" label="Notifications" sublabel="Alertes et rappels" />
            <MenuRow icon="🌐" label="Langue" value="Français" />
          </View>
        </View>

        {/* ── Admin ──────────────────────────────────────────────────── */}
        {user?.role && user.role !== 'USER' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Administration</Text>
            <View style={styles.menuCard}>
              <MenuRow
                icon="🛡️"
                label="Tableau de bord admin"
                sublabel="Gérer les compétitions et les utilisateurs"
                onPress={() => navigation.navigate('AdminDashboard')}
              />
            </View>
          </View>
        )}

        {/* ── Compte ─────────────────────────────────────────────────── */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Compte</Text>
          <View style={styles.menuCard}>
            <MenuRow
              icon={
                <View style={[styles.miniAvatar, { backgroundColor: avatarColor }]}>
                  <Text style={styles.miniAvatarText}>{initials || '👤'}</Text>
                </View>
              }
              label="Profil"
              sublabel="Avatar et pseudo"
              onPress={() => navigation.navigate('EditProfile')}
            />
            <MenuRow
              icon="🚪"
              label="Déconnexion"
              sublabel="Se déconnecter de l'application"
              danger
              loading={isLoggingOut}
              onPress={handleLogout}
            />
          </View>
        </View>
      </ScrollView>

      <BottomNav
        activeRoute="Profile"
        onNavigate={route => navigation.navigate(route as never)}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe:          { flex: 1, backgroundColor: colors.bg },
  flex:          { flex: 1 },
  scrollContent: { paddingBottom: spacing.xl },

  heroHeader:  { paddingHorizontal: spacing.xl, paddingTop: spacing.xxl, paddingBottom: spacing.lg },
  headerLabel: { fontSize: 13, fontWeight: '900', color: colors.cyan, textTransform: 'uppercase', letterSpacing: 2, marginBottom: 6 },
  headerTitle: { fontSize: 34, fontWeight: '900', color: colors.t1 },

  avatarCard: { marginHorizontal: spacing.lg, marginBottom: spacing.xl, backgroundColor: colors.s3, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.border, alignItems: 'center', paddingVertical: spacing.xxl, paddingHorizontal: spacing.xl },
  avatarCircle:   { width: 84, height: 84, borderRadius: 42, justifyContent: 'center', alignItems: 'center', marginBottom: spacing.lg },
  avatarInitials: { fontSize: 28, fontWeight: '900', color: colors.bg },
  miniAvatar:     { width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center' },
  miniAvatarText: { fontSize: 13, fontWeight: '900', color: colors.bg },
  profileName:    { fontSize: 22, fontWeight: '800', color: colors.t1, textAlign: 'center', marginBottom: 2 },
  profileUsername:{ fontSize: 14, fontWeight: '600', color: colors.cyan, textAlign: 'center', marginBottom: 4 },
  profileEmail:   { fontSize: 13, color: colors.t3, textAlign: 'center', marginBottom: spacing.md },
  memberBadge:    { paddingHorizontal: spacing.md, paddingVertical: 4, borderRadius: radius.full, backgroundColor: colors.border },
  memberBadgeText:{ fontSize: 11, fontWeight: '600', color: colors.t3 },

  section:      { marginHorizontal: spacing.lg, marginBottom: spacing.xl, gap: 10 },
  sectionTitle: { fontSize: 13, fontWeight: '900', color: colors.cyan, textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 2 },

  menuCard: { backgroundColor: colors.s3, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
});

export default ProfileScreen;
