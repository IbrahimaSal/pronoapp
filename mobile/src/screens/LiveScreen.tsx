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
];

const sportColors: Record<string, string> = {
  football: '#3B82F6',
  basketball: '#F97316',
  tennis: '#10B981',
};

const sportIcons: Record<string, string> = {
  football: '⚽',
  basketball: '🏀',
  tennis: '🎾',
};

interface CompetitionGroup {
  id: string;
  name: string;
  sportSlug: string;
  matches: LiveEventDto[];
}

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

// ─── Vue compétition (liste des matchs) ──────────────────────────────────────

const CompetitionView: React.FC<{
  group: CompetitionGroup;
  onBack: () => void;
  onMatchPress: (eventId: string) => void;
}> = ({ group, onBack, onMatchPress }) => {
  const accentColor = sportColors[group.sportSlug] || '#3B82F6';

  return (
    <View style={{ flex: 1 }}>
      {/* Header compétition */}
      <View style={styles.compHeader}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn} activeOpacity={0.7}>
          <Text style={styles.backArrow}>←</Text>
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.compHeaderName} numberOfLines={1}>
            {group.name}
          </Text>
          <Text style={styles.compHeaderSub}>
            {group.matches.length} match{group.matches.length !== 1 ? 's' : ''} en direct
          </Text>
        </View>
        <View style={[styles.compSportBadge, { backgroundColor: `${accentColor}22` }]}>
          <Text style={styles.compSportIcon}>{sportIcons[group.sportSlug] ?? '🏅'}</Text>
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {group.matches.map((event) => {
          const hs = event.liveScore?.homeScore ?? '0';
          const as_ = event.liveScore?.awayScore ?? '0';
          const minute = event.liveScore?.minute;
          const period = event.liveScore?.period;
          const timeLabel = minute ? `${minute}'` : (period ?? 'LIVE');

          return (
            <TouchableOpacity
              key={event.id}
              style={styles.matchCard}
              onPress={() => onMatchPress(event.id)}
              activeOpacity={0.7}
            >
              <View style={[styles.accentLine, { backgroundColor: accentColor }]} />

              {/* Badge live + temps */}
              <View style={styles.matchCardHeader}>
                <View style={styles.liveBadge}>
                  <View style={styles.liveBadgeDot} />
                  <Text style={styles.liveBadgeText}>LIVE {timeLabel}</Text>
                </View>
                <Text style={styles.detailIcon}>ℹ️</Text>
              </View>

              {/* Teams + Score */}
              <View style={styles.teamsRow}>
                <Text style={styles.teamName} numberOfLines={1}>
                  {event.homeCompetitor.name}
                </Text>
                <View style={[styles.scoreBox, { borderColor: accentColor }]}>
                  <Text style={[styles.scoreText, { color: accentColor }]}>
                    {hs} – {as_}
                  </Text>
                </View>
                <Text style={[styles.teamName, styles.teamNameRight]} numberOfLines={1}>
                  {event.awayCompetitor.name}
                </Text>
              </View>
              {event.sportSlug === 'tennis' && (event.sets?.length ?? 0) > 0 && (
                <Text style={[styles.setsRow, { color: accentColor }]}>
                  {event.sets!.map(s => `${s.homeScore}-${s.awayScore}`).join(' · ')}
                </Text>
              )}
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
};

// ─── Vue principale (liste des compétitions) ─────────────────────────────────

const LiveScreen: React.FC = () => {
  const navigation = useNavigation<LiveNavigationProp>();
  const [events, setEvents] = useState<LiveEventDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedSport, setSelectedSport] = useState('all');
  const [selectedCompetitionId, setSelectedCompetitionId] = useState<string | null>(null);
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

  // Grouper par compétition
  const competitionGroups: CompetitionGroup[] = Object.values(
    filteredEvents.reduce<Record<string, CompetitionGroup>>((acc, event) => {
      const key = event.competition.id;
      if (!acc[key]) {
        acc[key] = {
          id: key,
          name: event.competition.name,
          sportSlug: event.sportSlug,
          matches: [],
        };
      }
      acc[key].matches.push(event);
      return acc;
    }, {}),
  );

  // Si une compétition est sélectionnée
  const selectedGroup = selectedCompetitionId
    ? competitionGroups.find((g) => g.id === selectedCompetitionId) ?? null
    : null;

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

        {selectedGroup ? (
          /* ── Vue matchs d'une compétition ── */
          <CompetitionView
            group={selectedGroup}
            onBack={() => setSelectedCompetitionId(null)}
            onMatchPress={(id) => navigation.navigate('EventDetail', { eventId: id })}
          />
        ) : (
          /* ── Vue liste des compétitions ── */
          <>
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

            {/* Sport Chips */}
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
                  onPress={() => {
                    setSelectedSport(s.slug);
                    setSelectedCompetitionId(null);
                  }}
                  activeOpacity={0.7}
                >
                  <Text style={styles.tabIcon}>{s.icon}</Text>
                  <Text style={[styles.tabLabel, selectedSport === s.slug && styles.tabLabelActive]}>
                    {s.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {/* Competitions list */}
            <ScrollView
              style={styles.scrollView}
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false}
              refreshControl={
                <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#EF4444" />
              }
            >
              {competitionGroups.length === 0 ? (
                <View style={styles.emptyState}>
                  <Text style={styles.emptyIcon}>📡</Text>
                  <Text style={styles.emptyTitle}>Aucun match en direct</Text>
                  <Text style={styles.emptySubtitle}>
                    Les matchs en cours apparaîtront ici automatiquement
                  </Text>
                </View>
              ) : (
                competitionGroups.map((group) => {
                  const accentColor = sportColors[group.sportSlug] || '#3B82F6';
                  return (
                    <TouchableOpacity
                      key={group.id}
                      style={styles.competitionCard}
                      onPress={() => setSelectedCompetitionId(group.id)}
                      activeOpacity={0.7}
                    >
                      <View style={[styles.accentLine, { backgroundColor: accentColor }]} />
                      <View style={styles.competitionCardInner}>
                        <View style={[styles.sportIconBadge, { backgroundColor: `${accentColor}22` }]}>
                          <Text style={styles.sportIconText}>
                            {sportIcons[group.sportSlug] ?? '🏅'}
                          </Text>
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.competitionCardName} numberOfLines={1}>
                            {group.name}
                          </Text>
                          <Text style={[styles.competitionCardCount, { color: accentColor }]}>
                            {group.matches.length} match{group.matches.length !== 1 ? 's' : ''} en direct
                          </Text>
                        </View>
                        <Text style={styles.chevron}>›</Text>
                      </View>
                    </TouchableOpacity>
                  );
                })
              )}
            </ScrollView>
          </>
        )}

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

  // ── Header ──
  header: { paddingHorizontal: 24, paddingTop: 32, paddingBottom: 16 },
  headerTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 4 },
  liveDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#EF4444' },
  headerTitle: { fontSize: 28, fontWeight: '900', color: '#FFFFFF' },
  headerSub: { fontSize: 14, color: 'rgba(255,255,255,0.5)' },

  // ── Chips ──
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
  tabActive: { backgroundColor: 'rgba(239,68,68,0.15)', borderColor: '#EF4444' },
  tabIcon: { fontSize: 16 },
  tabLabel: { fontSize: 13, fontWeight: '700', color: 'rgba(255,255,255,0.5)' },
  tabLabelActive: { color: '#EF4444' },

  // ── Scroll ──
  scrollView: { flex: 1, marginTop: 12 },
  scrollContent: { paddingHorizontal: 16, paddingBottom: 120, gap: 10 },

  // ── Empty ──
  emptyState: { alignItems: 'center', paddingTop: 80 },
  emptyIcon: { fontSize: 48, marginBottom: 16 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: '#FFFFFF', marginBottom: 8 },
  emptySubtitle: { fontSize: 14, color: 'rgba(255,255,255,0.4)', textAlign: 'center' },

  // ── Carte compétition ──
  competitionCard: {
    backgroundColor: '#1E293B',
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  competitionCardInner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 14,
    marginTop: 3,
  },
  sportIconBadge: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sportIconText: { fontSize: 22 },
  competitionCardName: { fontSize: 15, fontWeight: '700', color: '#FFFFFF', marginBottom: 3 },
  competitionCardCount: { fontSize: 12, fontWeight: '600' },
  chevron: { fontSize: 22, color: 'rgba(255,255,255,0.3)', fontWeight: '300' },

  // ── Header compétition (couche 2) ──
  compHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 16,
    gap: 12,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backArrow: { fontSize: 20, color: '#FFFFFF', fontWeight: '700' },
  compHeaderName: { fontSize: 17, fontWeight: '800', color: '#FFFFFF' },
  compHeaderSub: { fontSize: 12, color: 'rgba(255,255,255,0.45)', marginTop: 2 },
  compSportBadge: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compSportIcon: { fontSize: 20 },

  // ── Carte match ──
  matchCard: {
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
  matchCardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, marginTop: 4 },
  detailIcon: { fontSize: 14 },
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

  teamsRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  teamName: { flex: 1, fontSize: 15, fontWeight: '700', color: '#FFFFFF' },
  teamNameRight: { textAlign: 'right' },
  setsRow: { fontSize: 12, fontWeight: '600', marginTop: 6, textAlign: 'center', opacity: 0.85 },
  scoreBox: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1.5,
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  scoreText: { fontSize: 18, fontWeight: '900' },

  // ── Bottom nav ──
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
