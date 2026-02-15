import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { leaguesService } from '../services/leagues.service';
import type { League } from '../types/league.types';

const MyLeaguesScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<any>>();
  const [leagues, setLeagues] = useState<League[]>([]);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      loadLeagues();
    }, []),
  );

  const loadLeagues = async () => {
    try {
      const data = await leaguesService.getMyLeagues();
      setLeagues(data);
    } catch (error) {
      console.error('Failed to load leagues:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Text style={styles.backText}>{'←'}</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Mes Leagues</Text>
        </View>

        {/* Action Buttons */}
        <View style={styles.actions}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => navigation.navigate('CreateLeague')}
          >
            <Text style={styles.actionIcon}>+</Text>
            <Text style={styles.actionText}>Créer</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionButton, styles.actionButtonSecondary]}
            onPress={() => navigation.navigate('JoinLeague')}
          >
            <Text style={styles.actionIcon}>🔗</Text>
            <Text style={styles.actionText}>Rejoindre</Text>
          </TouchableOpacity>
        </View>

        {loading ? (
          <ActivityIndicator size="large" color="#22D3EE" style={{ marginTop: 40 }} />
        ) : (
          <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
            {leagues.length === 0 ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyIcon}>🏆</Text>
                <Text style={styles.emptyTitle}>Pas encore de league</Text>
                <Text style={styles.emptyText}>Créez ou rejoignez une league pour commencer</Text>
              </View>
            ) : (
              leagues.map((league) => (
                <TouchableOpacity
                  key={league.id}
                  style={styles.leagueCard}
                  onPress={() => navigation.navigate('LeagueDetail', { leagueId: league.id })}
                >
                  <View style={styles.leagueHeader}>
                    <View style={styles.leagueAvatar}>
                      <Text style={styles.leagueInitial}>{league.name.charAt(0)}</Text>
                    </View>
                    <View style={styles.leagueInfo}>
                      <Text style={styles.leagueName}>{league.name}</Text>
                      {league.description && (
                        <Text style={styles.leagueDesc} numberOfLines={1}>
                          {league.description}
                        </Text>
                      )}
                    </View>
                    <View style={styles.typeBadge}>
                      <Text style={styles.typeText}>{league.type}</Text>
                    </View>
                  </View>

                  {league.inviteCode && (
                    <View style={styles.codeRow}>
                      <Text style={styles.codeLabel}>Code:</Text>
                      <Text style={styles.codeValue}>{league.inviteCode}</Text>
                    </View>
                  )}
                </TouchableOpacity>
              ))
            )}
          </ScrollView>
        )}
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F172A' },
  safeArea: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 12 },
  backButton: { padding: 8 },
  backText: { fontSize: 24, color: '#FFFFFF' },
  headerTitle: { fontSize: 24, fontWeight: '900', color: '#FFFFFF' },
  actions: { flexDirection: 'row', paddingHorizontal: 16, gap: 12, marginBottom: 16 },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 16,
    backgroundColor: '#22D3EE',
  },
  actionButtonSecondary: { backgroundColor: 'rgba(34,211,238,0.2)', borderWidth: 1, borderColor: '#22D3EE' },
  actionIcon: { fontSize: 18, color: '#FFFFFF', fontWeight: '700' },
  actionText: { fontSize: 16, fontWeight: '700', color: '#FFFFFF' },
  scrollView: { flex: 1 },
  scrollContent: { padding: 16, gap: 12 },
  emptyState: { alignItems: 'center', paddingTop: 60, gap: 8 },
  emptyIcon: { fontSize: 48 },
  emptyTitle: { fontSize: 20, fontWeight: '900', color: '#FFFFFF' },
  emptyText: { fontSize: 14, color: 'rgba(255,255,255,0.5)' },
  leagueCard: {
    backgroundColor: 'rgba(30,41,59,0.9)',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  leagueHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  leagueAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(34,211,238,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  leagueInitial: { fontSize: 20, fontWeight: '900', color: '#22D3EE' },
  leagueInfo: { flex: 1 },
  leagueName: { fontSize: 16, fontWeight: '700', color: '#FFFFFF' },
  leagueDesc: { fontSize: 12, color: 'rgba(255,255,255,0.5)', marginTop: 2 },
  typeBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  typeText: { fontSize: 10, fontWeight: '700', color: 'rgba(255,255,255,0.6)' },
  codeRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.1)' },
  codeLabel: { fontSize: 12, color: 'rgba(255,255,255,0.5)' },
  codeValue: { fontSize: 14, fontWeight: '900', color: '#22D3EE', letterSpacing: 2 },
});

export default MyLeaguesScreen;
