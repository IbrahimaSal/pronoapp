import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { adminService, AdminUser } from '../services/admin.service';

type RootStackParamList = {
  AdminUsers: undefined;
  AdminUserDetail: { userId: string };
};

type Nav = NativeStackNavigationProp<RootStackParamList, 'AdminUsers'>;

const ROLE_COLOR: Record<string, string> = {
  SUPERADMIN: '#F59E0B',
  ADMIN: '#3B82F6',
  USER: '#64748B',
};

const UserRow: React.FC<{ user: AdminUser; onPress: () => void }> = ({ user, onPress }) => (
  <TouchableOpacity style={styles.row} onPress={onPress} activeOpacity={0.7}>
    <View style={styles.avatar}>
      <Text style={styles.avatarText}>
        {(user.username?.[0] ?? '?').toUpperCase()}
      </Text>
    </View>
    <View style={styles.rowInfo}>
      <View style={styles.rowTop}>
        <Text style={styles.username}>{user.username}</Text>
        <View style={[styles.badge, { backgroundColor: ROLE_COLOR[user.role] ?? '#64748B' }]}>
          <Text style={styles.badgeText}>{user.role}</Text>
        </View>
      </View>
      <Text style={styles.email}>{user.email}</Text>
      {user.isSuspended && <Text style={styles.suspended}>SUSPENDU</Text>}
    </View>
  </TouchableOpacity>
);

const AdminUsersScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const load = useCallback(async (query: string, p: number, replace: boolean) => {
    if (replace) setLoading(true);
    else setLoadingMore(true);
    try {
      const res = await adminService.listUsers(query.trim() || undefined, p);
      setTotal(res.total);
      setUsers((prev) => (replace ? res.data : [...prev, ...res.data]));
      setPage(p);
    } catch {
      Alert.alert('Erreur', 'Impossible de charger les utilisateurs');
    } finally {
      if (replace) setLoading(false);
      else setLoadingMore(false);
    }
  }, []);

  useEffect(() => {
    load('', 1, true);
    return () => {
      if (searchTimer.current) clearTimeout(searchTimer.current);
    };
  }, [load]);

  const onSearch = (text: string) => {
    setQ(text);
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => load(text, 1, true), 400);
  };

  const onEndReached = () => {
    if (!loadingMore && users.length < total) {
      load(q, page + 1, false);
    }
  };

  return (
    <View style={styles.container}>
      <SafeAreaView style={{ flex: 1 }}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Text style={styles.backArrow}>‹</Text>
          </TouchableOpacity>
          <Text style={styles.title}>Utilisateurs</Text>
          <View style={{ width: 36 }} />
        </View>

        <View style={styles.searchWrap}>
          <TextInput
            style={styles.searchInput}
            placeholder="Rechercher par email ou username…"
            placeholderTextColor="#475569"
            value={q}
            onChangeText={onSearch}
            autoCapitalize="none"
            autoCorrect={false}
          />
        </View>

        <Text style={styles.count}>{total} utilisateur{total !== 1 ? 's' : ''}</Text>

        {loading ? (
          <ActivityIndicator color="#3B82F6" style={{ marginTop: 40 }} />
        ) : (
          <FlatList
            data={users}
            keyExtractor={(u) => u.id}
            renderItem={({ item }) => (
              <UserRow
                user={item}
                onPress={() => navigation.navigate('AdminUserDetail', { userId: item.id })}
              />
            )}
            onEndReached={onEndReached}
            onEndReachedThreshold={0.3}
            ListFooterComponent={loadingMore ? <ActivityIndicator color="#3B82F6" style={{ margin: 16 }} /> : null}
            ListEmptyComponent={<Text style={styles.empty}>Aucun utilisateur</Text>}
            contentContainerStyle={{ paddingBottom: 32 }}
          />
        )}
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  container:   { flex: 1, backgroundColor: '#0F172A' },
  header:      { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16 },
  backBtn:     { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  backArrow:   { color: '#E2E8F0', fontSize: 28, fontWeight: '300' },
  title:       { color: '#E2E8F0', fontSize: 18, fontWeight: '700' },
  searchWrap:  { marginHorizontal: 16, marginBottom: 8 },
  searchInput: { backgroundColor: '#1E293B', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10, color: '#E2E8F0', fontSize: 14 },
  count:       { color: '#64748B', fontSize: 12, marginHorizontal: 16, marginBottom: 8 },
  row:         { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#1E293B' },
  avatar:      { width: 40, height: 40, borderRadius: 20, backgroundColor: '#1E293B', alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  avatarText:  { color: '#94A3B8', fontSize: 16, fontWeight: '700' },
  rowInfo:     { flex: 1 },
  rowTop:      { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 2 },
  username:    { color: '#E2E8F0', fontSize: 14, fontWeight: '600' },
  email:       { color: '#64748B', fontSize: 12 },
  badge:       { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  badgeText:   { color: '#FFFFFF', fontSize: 10, fontWeight: '700' },
  suspended:   { color: '#EF4444', fontSize: 11, fontWeight: '600', marginTop: 2 },
  empty:       { textAlign: 'center', color: '#475569', marginTop: 60, fontSize: 14 },
});

export default AdminUsersScreen;
