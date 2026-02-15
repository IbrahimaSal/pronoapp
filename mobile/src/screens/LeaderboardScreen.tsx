import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { gamificationService } from '../services/gamification.service';
import type { LeaderboardEntry, RankingScope } from '../types/gamification.types';

type Tab = 'GLOBAL' | 'SPORT' | 'COMPETITION';

const LeaderboardScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<any>>();
  const [activeTab, setActiveTab] = useState<Tab>('GLOBAL');
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadLeaderboard(activeTab);
  }, [activeTab]);

  const loadLeaderboard = async (scope: RankingScope) => {
    setLoading(true);
    try {
      const data = await gamificationService.getLeaderboard(scope);
      setEntries(data);
    } catch (error) {
      console.error('Failed to load leaderboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const getRankStyle = (rank: number | null) => {
    if (rank === 1) return { bg: 'rgba(255,215,0,0.2)', color: '#FFD700' };
    if (rank === 2) return { bg: 'rgba(192,192,192,0.2)', color: '#C0C0C0' };
    if (rank === 3) return { bg: 'rgba(205,127,50,0.2)', color: '#CD7F32' };
    return { bg: 'transparent', color: '#FFFFFF' };
  };

  const tabs: { key: Tab; label: string }[] = [
    { key: 'GLOBAL', label: 'Global' },
    { key: 'SPORT', label: 'Par Sport' },
    { key: 'COMPETITION', label: 'Compétition' },
  ];

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Text style={styles.backText}>{'←'}</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Classements</Text>
        </View>

        {/* Tabs */}
        <View style={styles.tabs}>
          {tabs.map((tab) => (
            <TouchableOpacity
              key={tab.key}
              style={[styles.tab, activeTab === tab.key && styles.tabActive]}
              onPress={() => setActiveTab(tab.key)}
            >
              <Text style={[styles.tabText, activeTab === tab.key && styles.tabTextActive]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {loading ? (
          <ActivityIndicator size="large" color="#22D3EE" style={{ marginTop: 40 }} />
        ) : (
          <ScrollView contentContainerStyle={styles.scrollContent}>
            {entries.length === 0 ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyIcon}>📊</Text>
                <Text style={styles.emptyText}>Aucun classement disponible</Text>
              </View>
            ) : (
              entries.map((entry, index) => {
                const rankStyle = getRankStyle(entry.rank);
                return (
                  <View
                    key={entry.id}
                    style={[styles.row, { backgroundColor: rankStyle.bg }]}
                  >
                    <Text style={[styles.rank, { color: rankStyle.color }]}>
                      #{entry.rank ?? index + 1}
                    </Text>
                    <View style={styles.avatar}>
                      <Text style={styles.avatarText}>
                        {entry.user.username.charAt(0).toUpperCase()}
                      </Text>
                    </View>
                    <View style={styles.userInfo}>
                      <Text style={styles.username}>{entry.user.username}</Text>
                      <Text style={styles.stats}>
                        {entry.correctPredictions}/{entry.predictionsCount} correct
                      </Text>
                    </View>
                    <View style={styles.pointsContainer}>
                      <Text style={styles.points}>{entry.totalPoints}</Text>
                      <Text style={styles.pointsLabel}>pts</Text>
                    </View>
                  </View>
                );
              })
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
  tabs: { flexDirection: 'row', paddingHorizontal: 16, gap: 8, marginBottom: 16 },
  tab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  tabActive: { backgroundColor: '#22D3EE' },
  tabText: { fontSize: 13, fontWeight: '700', color: 'rgba(255,255,255,0.5)' },
  tabTextActive: { color: '#FFFFFF' },
  scrollContent: { padding: 16, gap: 8 },
  emptyState: { alignItems: 'center', paddingTop: 60, gap: 8 },
  emptyIcon: { fontSize: 48 },
  emptyText: { fontSize: 16, color: 'rgba(255,255,255,0.5)' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  rank: { fontSize: 16, fontWeight: '900', width: 36, textAlign: 'center' },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(34,211,238,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: { fontSize: 16, fontWeight: '900', color: '#22D3EE' },
  userInfo: { flex: 1 },
  username: { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },
  stats: { fontSize: 12, color: 'rgba(255,255,255,0.4)', marginTop: 2 },
  pointsContainer: { alignItems: 'flex-end' },
  points: { fontSize: 20, fontWeight: '900', color: '#22D3EE' },
  pointsLabel: { fontSize: 10, color: 'rgba(255,255,255,0.4)' },
});

export default LeaderboardScreen;
