import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  ScrollView,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { tokenStorage } from '../utils/tokenStorage';
import { authService } from '../services/auth.service';
import { googleAuthService } from '../services/googleAuth.service';
import type { User } from '../types/auth.types';

type RootStackParamList = {
  AuthChoice: undefined;
  Profile: undefined;
  Dashboard: undefined;
  Leaderboard: undefined;
  MyLeagues: undefined;
  MyPredictions: undefined;
  Results: undefined;
  Live: undefined;
  AdminDashboard: undefined;
};

type ProfileNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Profile'>;

// ── NavLink ────────────────────────────────────────────────────────────────────

const NavLink: React.FC<{
  icon: string; label: string; active?: boolean; onPress?: () => void;
}> = ({ icon, label, active = false, onPress }) => (
  <TouchableOpacity
    style={[styles.navItem, active && styles.navItemActive]}
    onPress={onPress}
    activeOpacity={0.7}
  >
    <Text style={styles.navIcon}>{icon}</Text>
    <Text style={[styles.navLabel, active && styles.navLabelActive]}>{label}</Text>
  </TouchableOpacity>
);

// ── MenuRow ────────────────────────────────────────────────────────────────────

const MenuRow: React.FC<{
  icon: string;
  label: string;
  sublabel?: string;
  value?: string;
  onPress?: () => void;
  danger?: boolean;
  loading?: boolean;
  showChevron?: boolean;
}> = ({ icon, label, sublabel, value, onPress, danger = false, loading = false, showChevron = true }) => (
  <TouchableOpacity
    style={styles.menuRow}
    onPress={onPress}
    activeOpacity={onPress ? 0.7 : 1}
    disabled={loading || !onPress}
  >
    <View style={[styles.menuIconBox, danger && styles.menuIconBoxDanger]}>
      <Text style={styles.menuIcon}>{icon}</Text>
    </View>
    <View style={styles.menuLabels}>
      <Text style={[styles.menuLabel, danger && styles.menuLabelDanger]}>{label}</Text>
      {sublabel ? <Text style={styles.menuSublabel}>{sublabel}</Text> : null}
    </View>
    {loading ? (
      <ActivityIndicator size="small" color={danger ? '#EF4444' : '#22D3EE'} />
    ) : value ? (
      <Text style={styles.menuValue}>{value}</Text>
    ) : showChevron ? (
      <Text style={[styles.menuChevron, danger && { color: '#EF4444' }]}>›</Text>
    ) : null}
  </TouchableOpacity>
);

// ── Screen ─────────────────────────────────────────────────────────────────────

const ProfileScreen: React.FC = () => {
  const navigation = useNavigation<ProfileNavigationProp>();
  const [user, setUser] = useState<User | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const userData = await tokenStorage.getUser();
      setUser(userData);
    } catch (error) {
      console.error('Error loading user:', error);
    }
  };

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
            } catch (error) {
              console.error('Logout error:', error);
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
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <ScrollView
          style={styles.scrollView}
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
                <View style={styles.avatarCircle}>
                  <Text style={styles.avatarInitials}>
                    {initials || '👤'}
                  </Text>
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
              <ActivityIndicator color="#22D3EE" size="large" />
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
              <View style={styles.menuDivider} />
              <MenuRow
                icon="🏆"
                label="Mes Ligues"
                sublabel="Ligues et classements"
                onPress={() => navigation.navigate('MyLeagues')}
              />
            </View>
          </View>

          {/* ── Paramètres ─────────────────────────────────────────────── */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Paramètres</Text>
            <View style={styles.menuCard}>
              <MenuRow
                icon="⚙️"
                label="Paramètres"
                sublabel="Préférences de l'application"
              />
              <View style={styles.menuDivider} />
              <MenuRow
                icon="🔔"
                label="Notifications"
                sublabel="Alertes et rappels"
              />
              <View style={styles.menuDivider} />
              <MenuRow
                icon="🌐"
                label="Langue"
                value="Français"
                showChevron={false}
              />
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

        {/* ── Bottom Navigation ──────────────────────────────────────── */}
        <View style={styles.bottomNav}>
          <View style={styles.bottomNavBar}>
            <NavLink icon="🏠" label="Accueil" onPress={() => navigation.navigate('Dashboard')} />
            <NavLink icon="🏆" label="Classements" onPress={() => navigation.navigate('Leaderboard')} />
            <NavLink icon="🔴" label="Live" onPress={() => navigation.navigate('Live')} />
            <NavLink icon="📊" label="Résultats" onPress={() => navigation.navigate('Results')} />
            <NavLink icon="👤" label="Profil" active />
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  container:     { flex: 1, backgroundColor: '#0F172A' },
  safeArea:      { flex: 1 },
  scrollView:    { flex: 1 },
  scrollContent: { paddingBottom: 120 },

  // ── Header ──────────────────────────────────────────────────────────────────
  heroHeader: { paddingHorizontal: 24, paddingTop: 32, paddingBottom: 20 },
  headerLabel: {
    fontSize: 13,
    fontWeight: '900',
    color: '#22D3EE',
    textTransform: 'uppercase',
    letterSpacing: 2,
    marginBottom: 6,
  },
  headerTitle: { fontSize: 34, fontWeight: '900', color: '#FFFFFF' },

  // ── Avatar card ─────────────────────────────────────────────────────────────
  avatarCard: {
    marginHorizontal: 20,
    marginBottom: 24,
    backgroundColor: '#1E293B',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    paddingVertical: 32,
    paddingHorizontal: 24,
  },
  avatarCircle: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: 'rgba(34,211,238,0.12)',
    borderWidth: 2,
    borderColor: '#22D3EE',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  avatarInitials: {
    fontSize: 28,
    fontWeight: '900',
    color: '#22D3EE',
  },
  profileName: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 2,
  },
  profileUsername: {
    fontSize: 14,
    fontWeight: '600',
    color: '#22D3EE',
    textAlign: 'center',
    marginBottom: 4,
  },
  profileEmail: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.4)',
    textAlign: 'center',
    marginBottom: 12,
  },
  memberBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.07)',
  },
  memberBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.4)',
  },

  // ── Sections ────────────────────────────────────────────────────────────────
  section: { marginHorizontal: 20, marginBottom: 24, gap: 10 },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '900',
    color: '#22D3EE',
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    marginBottom: 2,
  },

  // ── Menu card ───────────────────────────────────────────────────────────────
  menuCard: {
    backgroundColor: '#1E293B',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    overflow: 'hidden',
  },
  menuDivider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.06)',
    marginLeft: 64,
  },

  // ── Menu row ────────────────────────────────────────────────────────────────
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 12,
  },
  menuIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.07)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuIconBoxDanger: { backgroundColor: 'rgba(239,68,68,0.12)' },
  menuIcon: { fontSize: 17 },
  menuLabels: { flex: 1 },
  menuLabel: { fontSize: 15, fontWeight: '600', color: '#FFFFFF' },
  menuLabelDanger: { color: '#EF4444' },
  menuSublabel: { fontSize: 12, color: 'rgba(255,255,255,0.35)', marginTop: 1 },
  menuValue: { fontSize: 14, color: 'rgba(255,255,255,0.4)', fontWeight: '500' },
  menuChevron: { fontSize: 22, color: 'rgba(255,255,255,0.25)', fontWeight: '300' },

  // ── Bottom nav (identique HomeScreen/LiveScreen) ─────────────────────────────
  bottomNav: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(15,23,42,0.97)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)',
  },
  bottomNavBar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 20,
    gap: 8,
  },
  navItem:        { alignItems: 'center', gap: 6, paddingVertical: 8, paddingHorizontal: 8, borderRadius: 12 },
  navItemActive:  { backgroundColor: 'rgba(255,255,255,0.2)' },
  navIcon:        { fontSize: 20 },
  navLabel:       { fontSize: 12, fontWeight: '700', color: 'rgba(255,255,255,0.5)' },
  navLabelActive: { color: '#FFFFFF' },
});

export default ProfileScreen;
