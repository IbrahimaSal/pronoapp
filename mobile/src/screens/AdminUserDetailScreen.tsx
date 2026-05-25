import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { adminService, AdminUser } from '../services/admin.service';
import { tokenStorage } from '../utils/tokenStorage';

type RootStackParamList = {
  AdminUserDetail: { userId: string };
};

type RouteT = RouteProp<RootStackParamList, 'AdminUserDetail'>;

const ROLE_OPTIONS: Array<'USER' | 'ADMIN'> = ['USER', 'ADMIN'];

const AdminUserDetailScreen: React.FC = () => {
  const navigation = useNavigation();
  const route = useRoute<RouteT>();
  const { userId } = route.params;

  const [user, setUser] = useState<AdminUser | null>(null);
  const [viewerRole, setViewerRole] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [isSuspended, setIsSuspended] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const [u, me] = await Promise.all([adminService.getUser(userId), tokenStorage.getUser()]);
        if (!active) return;
        setUser(u);
        setUsername(u.username);
        setEmail(u.email);
        setIsSuspended(u.isSuspended);
        setViewerRole(me?.role ?? null);
      } catch {
        if (!active) return;
        Alert.alert('Erreur', 'Impossible de charger l\'utilisateur');
        navigation.goBack();
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => { active = false; };
  }, [userId, navigation]);

  const save = async () => {
    if (!user) return;
    setSaving(true);
    try {
      await adminService.patchUser(user.id, { username, email, isSuspended });
      setUser((prev) => prev ? { ...prev, username, email, isSuspended } : prev);
      Alert.alert('Enregistré', 'Profil mis à jour');
    } catch {
      Alert.alert('Erreur', 'Impossible de sauvegarder');
    } finally {
      setSaving(false);
    }
  };

  const changeRole = async (role: 'USER' | 'ADMIN') => {
    if (!user || role === user.role) return;
    Alert.alert(
      'Changer le rôle',
      `Attribuer le rôle ${role} à ${user.username} ?`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Confirmer',
          style: 'destructive',
          onPress: async () => {
            try {
              await adminService.patchUserRole(user.id, role);
              setUser((prev) => prev ? { ...prev, role } : prev);
            } catch {
              Alert.alert('Erreur', 'Impossible de changer le rôle');
            }
          },
        },
      ],
    );
  };

  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator color="#3B82F6" />
      </View>
    );
  }

  if (!user) return null;

  const isSuperAdmin = viewerRole === 'SUPERADMIN';

  return (
    <View style={styles.container}>
      <SafeAreaView style={{ flex: 1 }}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Text style={styles.backArrow}>‹</Text>
          </TouchableOpacity>
          <Text style={styles.title}>Détail utilisateur</Text>
          <View style={{ width: 36 }} />
        </View>

        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.profileHeader}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{(user.username?.[0] ?? '?').toUpperCase()}</Text>
            </View>
            <Text style={styles.profileName}>{user.firstName} {user.lastName}</Text>
            <Text style={styles.profileSub}>Inscrit le {new Date(user.createdAt).toLocaleDateString('fr-FR')}</Text>
          </View>

          <Text style={styles.sectionLabel}>Informations</Text>

          <View style={styles.field}>
            <Text style={styles.label}>Username</Text>
            <TextInput
              style={styles.input}
              value={username}
              onChangeText={setUsername}
              autoCapitalize="none"
              autoCorrect={false}
              placeholderTextColor="#475569"
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Email</Text>
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              placeholderTextColor="#475569"
            />
          </View>

          <Text style={styles.sectionLabel}>Statut</Text>

          <View style={styles.toggleRow}>
            <View>
              <Text style={styles.toggleLabel}>Compte suspendu</Text>
              <Text style={styles.toggleSub}>L'utilisateur ne peut plus se connecter</Text>
            </View>
            <Switch
              value={isSuspended}
              onValueChange={setIsSuspended}
              trackColor={{ false: '#334155', true: '#EF4444' }}
              thumbColor="#FFFFFF"
            />
          </View>

          {isSuperAdmin && user.role !== 'SUPERADMIN' && (
            <>
              <Text style={styles.sectionLabel}>Rôle</Text>
              <View style={styles.roleRow}>
                {ROLE_OPTIONS.map((r) => (
                  <TouchableOpacity
                    key={r}
                    style={[styles.roleBtn, user.role === r && styles.roleBtnActive]}
                    onPress={() => changeRole(r)}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.roleBtnText, user.role === r && styles.roleBtnTextActive]}>{r}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </>
          )}

          <TouchableOpacity
            style={[styles.saveBtn, saving && styles.saveBtnDisabled]}
            onPress={save}
            disabled={saving}
            activeOpacity={0.8}
          >
            {saving
              ? <ActivityIndicator color="#FFFFFF" />
              : <Text style={styles.saveBtnText}>Enregistrer</Text>
            }
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  container:        { flex: 1, backgroundColor: '#0F172A' },
  header:           { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16 },
  backBtn:          { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  backArrow:        { color: '#E2E8F0', fontSize: 28, fontWeight: '300' },
  title:            { color: '#E2E8F0', fontSize: 18, fontWeight: '700' },
  content:          { paddingHorizontal: 16, paddingBottom: 48 },
  profileHeader:    { alignItems: 'center', paddingVertical: 24 },
  avatar:           { width: 72, height: 72, borderRadius: 36, backgroundColor: '#1E293B', alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  avatarText:       { color: '#94A3B8', fontSize: 28, fontWeight: '700' },
  profileName:      { color: '#E2E8F0', fontSize: 20, fontWeight: '700' },
  profileSub:       { color: '#64748B', fontSize: 13, marginTop: 4 },
  sectionLabel:     { color: '#64748B', fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1, marginTop: 24, marginBottom: 10 },
  field:            { marginBottom: 12 },
  label:            { color: '#94A3B8', fontSize: 12, marginBottom: 4 },
  input:            { backgroundColor: '#1E293B', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 11, color: '#E2E8F0', fontSize: 14 },
  toggleRow:        { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#1E293B', borderRadius: 10, padding: 14 },
  toggleLabel:      { color: '#E2E8F0', fontSize: 14, fontWeight: '600' },
  toggleSub:        { color: '#64748B', fontSize: 12, marginTop: 2 },
  roleRow:          { flexDirection: 'row', gap: 12 },
  roleBtn:          { flex: 1, paddingVertical: 12, borderRadius: 10, backgroundColor: '#1E293B', alignItems: 'center' },
  roleBtnActive:    { backgroundColor: '#3B82F6' },
  roleBtnText:      { color: '#64748B', fontSize: 14, fontWeight: '600' },
  roleBtnTextActive: { color: '#FFFFFF' },
  saveBtn:          { marginTop: 32, backgroundColor: '#3B82F6', borderRadius: 12, paddingVertical: 15, alignItems: 'center' },
  saveBtnDisabled:  { opacity: 0.5 },
  saveBtnText:      { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
});

export default AdminUserDetailScreen;
