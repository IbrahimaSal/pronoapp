import React, { useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { liveService, LiveEventDto } from '../services/live.service';

type RootStackParamList = {
  Live: undefined;
  EventDetail: { eventId: string };
  Dashboard: undefined;
  Leaderboard: undefined;
  MyLeagues: undefined;
  Results: undefined;
  Profile: undefined;
};

type LiveNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Live'>;

const SPORTS = [
  { slug: 'all', label: 'Tous', icon: '🏅' },
  { slug: 'football', label: 'Football', icon: '⚽' },
  { slug: 'basketball', label: 'Basketball', icon: '🏀' },
  { slug: 'tennis', label: 'Tennis', icon: '🎾' },
  { slug: 'rugby', label: 'Rugby', icon: '🏉' },
];

const sportColors: Record<string, string> = {
  football: '#3B82F6',
  basketball: '#F97316',
  tennis: '#10B981',
  rugby: '#8B5CF6',
};

const NavLink: React.FC<{
  icon: string;
  label: string;
  active?: boolean;
  onPress?: () => void;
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

const LiveScreen: React.FC = () => {
  const navigation = useNavigation<LiveNavigationProp>();
  const [events, setEvents] = useState<LiveEventDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedSport, setSelectedSport] = useState('all');
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const loadEvents = useCallback(async () => {
    try {
      const sport = selectedSport === 'all' ? undefined : selectedSport;
      const data = await liveService.getLiveEvents(sport);
      setEvents(data);
    } catch {
      // keep current state
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [selectedSport]);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      loadEvents();

      intervalRef.current = setInterval(loadEvents, 30000);
      return () => {
        if (intervalRef.current) clearInterval(intervalRef.current);
      };
    }, [loadEvents]),
  );

  const onRefresh = () => {
    setRefreshing(true);
    loadEvents();
  };

  const filteredEvents =
    selectedSport === 'all'
      ? events
      : events.filter((e) => e.sportSlug === selectedSport);

  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#EF4444" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerTitleRow}>
            <View style={styles.liveDot} />
            <Text style={styles.headerTitle}>En Direct</Text>
          </View>
          <Text style={styles.headerSub}>
            {filteredEvents.length} match{filteredEvents.length !== 1 ? 's' : ''} en cours
          </Text>
        </View>

        {/* Sport Tabs */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.tabsContainer}
          contentContainerStyle={styles.tabsContent}
        >
          {SPORTS.map((s) => (
            <TouchableOpacity
              key={s.slug}
              style={[styles.tab, selectedSport === s.slug && styles.tabActive]}
              onPress={() => setSelectedSport(s.slug)}
              activeOpacity={0.7}
            >
              <Text style={styles.tabIcon}>{s.icon}</Text>
              <Text style={[styles.tabLabel, selectedSport === s.slug && styles.tabLabelActive]}>
                {s.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Events */}
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#EF4444" />
          }
        >
          {filteredEvents.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyIcon}>📡</Text>
              <Text style={styles.emptyTitle}>Aucun match en direct</Text>
              <Text style={styles.emptySubtitle}>
                Les matchs en cours apparaîtront ici automatiquement
              </Text>
            </View>
          ) : (
            filteredEvents.map((event) => {
              const accentColor = sportColors[event.sportSlug] || '#3B82F6';
              const hs = event.liveScore?.homeScore ?? '-';
              const as_ = event.liveScore?.awayScore ?? '-';
              const minute = event.liveScore?.minute;
              const period = event.liveScore?.period;

              return (
                <TouchableOpacity
                  key={event.id}
                  style={styles.eventCard}
                  onPress={() => navigation.navigate('EventDetail', { eventId: event.id })}
                  activeOpacity={0.7}
                >
                  <View style={[styles.accentLine, { backgroundColor: accentColor }]} />

                  {/* Live badge + competition */}
                  <View style={styles.cardHeader}>
                    <View style={styles.liveBadge}>
                      <View style={styles.liveBadgeDot} />
                      <Text style={styles.liveBadgeText}>
                        {minute ? `LIVE ${minute}'` : 'LIVE'}
                      </Text>
                    </View>
                    <Text style={styles.competitionName}>{event.competition.name}</Text>
                    {period && <Text style={styles.periodText}>{period}</Text>}
                  </View>

                  {/* Teams + Score */}
                  <View style={styles.teamsRow}>
                    <View style={styles.team}>
                      <Text style={styles.teamName} numberOfLines={1}>
                        {event.homeCompetitor.name}
                      </Text>
                    </View>
                    <View style={[styles.scoreBox, { borderColor: accentColor }]}>
                      <Text style={[styles.scoreText, { color: accentColor }]}>
                        {hs} - {as_}
                      </Text>
                    </View>
                    <View style={styles.team}>
                      <Text style={[styles.teamName, styles.teamNameRight]} numberOfLines={1}>
                        {event.awayCompetitor.name}
                      </Text>
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })
          )}
        </ScrollView>

        {/* Bottom Navigation */}
        <View style={styles.bottomNav}>
          <View style={styles.bottomNavBar}>
            <NavLink icon="🏠" label="Accueil" onPress={() => navigation.navigate('Dashboard')} />
            <NavLink icon="🏆" label="Classements" onPress={() => navigation.navigate('Leaderboard')} />
            <NavLink icon="🔴" label="Live" active />
            <NavLink icon="📊" label="Résultats" onPress={() => navigation.navigate('Results')} />
            <NavLink icon="👤" label="Profil" onPress={() => navigation.navigate('Profile')} />
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F172A' },
  safeArea: { flex: 1 },

  header: { paddingHorizontal: 24, paddingTop: 32, paddingBottom: 16 },
  headerTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 4 },
  liveDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#EF4444',
  },
  headerTitle: { fontSize: 28, fontWeight: '900', color: '#FFFFFF' },
  headerSub: { fontSize: 14, color: 'rgba(255,255,255,0.5)' },

  tabsContainer: { maxHeight: 56 },
  tabsContent: { paddingHorizontal: 16, gap: 8, alignItems: 'center' },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  tabActive: {
    backgroundColor: 'rgba(239,68,68,0.15)',
    borderColor: '#EF4444',
  },
  tabIcon: { fontSize: 16 },
  tabLabel: { fontSize: 13, fontWeight: '700', color: 'rgba(255,255,255,0.5)' },
  tabLabelActive: { color: '#EF4444' },

  scrollView: { flex: 1, marginTop: 12 },
  scrollContent: { paddingHorizontal: 16, paddingBottom: 120, gap: 12 },

  emptyState: { alignItems: 'center', paddingTop: 80 },
  emptyIcon: { fontSize: 48, marginBottom: 16 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: '#FFFFFF', marginBottom: 8 },
  emptySubtitle: { fontSize: 14, color: 'rgba(255,255,255,0.4)', textAlign: 'center' },

  eventCard: {
    backgroundColor: '#1E293B',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    overflow: 'hidden',
  },
  accentLine: {
    position: 'absolute',
    top: 0, left: 0, right: 0,
    height: 3,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },

  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 14,
    marginTop: 4,
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(239,68,68,0.15)',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.4)',
  },
  liveBadgeDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#EF4444' },
  liveBadgeText: { fontSize: 10, fontWeight: '900', color: '#EF4444' },
  competitionName: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.5)',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  periodText: { fontSize: 11, fontWeight: '700', color: 'rgba(255,255,255,0.4)' },

  teamsRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  team: { flex: 1 },
  teamName: { fontSize: 15, fontWeight: '700', color: '#FFFFFF' },
  teamNameRight: { textAlign: 'right' },
  scoreBox: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1.5,
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  scoreText: { fontSize: 18, fontWeight: '900' },

  bottomNav: {
    position: 'absolute',
    bottom: 0, left: 0, right: 0,
    backgroundColor: 'rgba(15,23,42,0.95)',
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
  navItem: {
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderRadius: 12,
  },
  navItemActive: { backgroundColor: 'rgba(239,68,68,0.15)' },
  navIcon: { fontSize: 20 },
  navLabel: { fontSize: 12, fontWeight: '700', color: 'rgba(255,255,255,0.5)' },
  navLabelActive: { color: '#EF4444' },
});

export default LiveScreen;
