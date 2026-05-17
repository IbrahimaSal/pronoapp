import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';

const AdminUsersScreen: React.FC = () => {
  const navigation = useNavigation();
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
        <View style={styles.center}>
          <Text style={styles.icon}>👥</Text>
          <Text style={styles.label}>Gestion des utilisateurs</Text>
          <Text style={styles.sub}>Disponible prochainement</Text>
        </View>
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F172A' },
  header:    { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16 },
  backBtn:   { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  backArrow: { color: '#E2E8F0', fontSize: 28, fontWeight: '300' },
  title:     { color: '#E2E8F0', fontSize: 18, fontWeight: '700' },
  center:    { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  icon:      { fontSize: 48 },
  label:     { fontSize: 18, fontWeight: '700', color: '#E2E8F0' },
  sub:       { fontSize: 14, color: '#64748B' },
});

export default AdminUsersScreen;
