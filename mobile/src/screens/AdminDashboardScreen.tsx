import React, { useEffect, useState } from 'react';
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
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { adminService, AdminStats } from '../services/admin.service';
import { tokenStorage } from '../utils/tokenStorage';

type RootStackParamList = {
  AdminDashboard: undefined;
  AdminCompetitions: undefined;
  AdminUsers: undefined;
  AdminScoring: undefined;
  AdminBadges: undefined;
};

type Nav = NativeStackNavigationProp<RootStackParamList, 'AdminDashboard'>;

const AdminDashboardScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [role, setRole] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [s, user] = await Promise.all([adminService.getStats(), tokenStorage.getUser()]);
        setStats(s);
        setRole(user?.role ?? null);
      } catch {
        Alert.alert('Erreur', 'Impossible de charger le tableau de bord');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const isSuperAdmin = role === 'SUPERADMIN';

  return (
    <View style={styles.container}>
      <SafeAreaView style={{ flex: 1 }}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Text style={styles.backArrow}>‹</Text>
          </TouchableOpacity>
          <Text style={styles.title}>Administration</Text>
          <View style={{ width: 36 }} />
        </View>

        {loading ? (
          <ActivityIndicator color="#22D3EE" style={{ marginTop: 48 }} />
        ) : (
          <ScrollView contentContainerStyle={styles.content}>
            {/* Métriques */}
            <View style={styles.metricsRow}>
              <View style={styles.metricCard}>
                <Text style={styles.metricValue}>{stats?.usersCount ?? '—'}</Text>
                <Text style={styles.metricLabel}>Utilisateurs</Text>
              </View>
              <View style={styles.metricCard}>
                <Text style={styles.metricValue}>{stats?.competitionsCount ?? '—'}</Text>
                <Text style={styles.metricLabel}>Compétitions actives</Text>
              </View>
            </View>

            {/* Tuiles */}
            <Text style={styles.sectionTitle}>Modules</Text>

            <TouchableOpacity
              style={[styles.tile, !isSuperAdmin && styles.tileDisabled]}
              onPress={() => {
                if (isSuperAdmin) {
                  navigation.navigate('AdminCompetitions');
                } else {
                  Alert.alert('Accès restreint', 'Accès réservé au SuperAdmin');
                }
              }}
              activeOpacity={isSuperAdmin ? 0.7 : 1}
            >
              <Text style={styles.tileIcon}>🏆</Text>
              <View style={styles.tileLabels}>
                <Text style={[styles.tileName, !isSuperAdmin && styles.tileNameDisabled]}>
                  Compétitions
                </Text>
                <Text style={styles.tileSub}>
                  {isSuperAdmin ? 'Gérer les compétitions disponibles' : 'Accès réservé au SuperAdmin'}
                </Text>
              </View>
              <Text style={[styles.tileChevron, !isSuperAdmin && styles.tileChevronDisabled]}>›</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.tile}
              onPress={() => navigation.navigate('AdminUsers')}
              activeOpacity={0.7}
            >
              <Text style={styles.tileIcon}>👥</Text>
              <View style={styles.tileLabels}>
                <Text style={styles.tileName}>Utilisateurs</Text>
                <Text style={styles.tileSub}>Consulter et modérer les comptes</Text>
              </View>
              <Text style={styles.tileChevron}>›</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.tile, !isSuperAdmin && styles.tileDisabled]}
              onPress={() => {
                if (isSuperAdmin) {
                  navigation.navigate('AdminScoring');
                } else {
                  Alert.alert('Accès restreint', 'Accès réservé au SuperAdmin');
                }
              }}
              activeOpacity={isSuperAdmin ? 0.7 : 1}
            >
              <Text style={styles.tileIcon}>📊</Text>
              <View style={styles.tileLabels}>
                <Text style={[styles.tileName, !isSuperAdmin && styles.tileNameDisabled]}>
                  Scoring
                </Text>
                <Text style={styles.tileSub}>
                  {isSuperAdmin ? 'Règles globales et paramètres' : 'Accès réservé au SuperAdmin'}
                </Text>
              </View>
              <Text style={[styles.tileChevron, !isSuperAdmin && styles.tileChevronDisabled]}>›</Text>
            </TouchableOpacity>

            {isSuperAdmin && (
              <TouchableOpacity
                style={styles.tile}
                onPress={() => navigation.navigate('AdminBadges')}
                activeOpacity={0.7}
              >
                <Text style={styles.tileIcon}>🏅</Text>
                <View style={styles.tileLabels}>
                  <Text style={styles.tileName}>Badges</Text>
                  <Text style={styles.tileSub}>Créer et configurer les badges de gamification</Text>
                </View>
                <Text style={styles.tileChevron}>›</Text>
              </TouchableOpacity>
            )}
          </ScrollView>
        )}
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  container:          { flex: 1, backgroundColor: '#0F172A' },
  header:             { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16 },
  backBtn:            { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  backArrow:          { color: '#E2E8F0', fontSize: 28, fontWeight: '300' },
  title:              { color: '#E2E8F0', fontSize: 18, fontWeight: '700' },
  content:            { padding: 16, gap: 12 },
  metricsRow:         { flexDirection: 'row', gap: 12, marginBottom: 8 },
  metricCard:         { flex: 1, backgroundColor: '#1E293B', borderRadius: 14, padding: 20, alignItems: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  metricValue:        { fontSize: 32, fontWeight: '900', color: '#22D3EE', marginBottom: 4 },
  metricLabel:        { fontSize: 12, fontWeight: '600', color: '#64748B', textAlign: 'center' },
  sectionTitle:       { fontSize: 13, fontWeight: '900', color: '#22D3EE', textTransform: 'uppercase', letterSpacing: 1.5, marginTop: 8 },
  tile:               { backgroundColor: '#1E293B', borderRadius: 14, padding: 18, flexDirection: 'row', alignItems: 'center', gap: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  tileDisabled:       { opacity: 0.45 },
  tileIcon:           { fontSize: 28 },
  tileLabels:         { flex: 1 },
  tileName:           { fontSize: 16, fontWeight: '700', color: '#E2E8F0', marginBottom: 2 },
  tileNameDisabled:   { color: '#64748B' },
  tileSub:            { fontSize: 12, color: '#64748B' },
  tileChevron:        { fontSize: 24, color: 'rgba(255,255,255,0.25)', fontWeight: '300' },
  tileChevronDisabled:{ color: '#334155' },
});

export default AdminDashboardScreen;
