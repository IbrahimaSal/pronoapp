import React, { useState, useCallback } from 'react';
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
import { tokenStorage } from '../utils/tokenStorage';
import { leaguesService } from '../services/leagues.service';
import { eventsService } from '../services/events.service';
import { predictionsService } from '../services/predictions.service';
import type { League } from '../types/league.types';
import type { EventDetail } from '../types/event.types';

type RootStackParamList = {
  Dashboard: undefined;
  Profile: undefined;
  SportEvents: { sportId: string; sportName: string; sportIcon: string };
  MyLeagues: undefined;
  Leaderboard: undefined;
  Results: undefined;
  Live: undefined;
  EventDetail: { eventId: string };
  LeagueDetail: { leagueId: string };
  LeagueMatchday: { leagueId: string; leagueName: string };
  CreateLeague: undefined;
  JoinLeague: undefined;
};

type HomeNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Dashboard'>;

const sportIcons: Record<string, string> = {
  football: '⚽', basketball: '🏀', tennis: '🎾', rugby: '🏉',
};

// ── Status helper ──────────────────────────────────────────────────────────────

type StatusType = 'LIVE' | 'URGENT' | 'TO_DO' | 'UP_TO_DATE';

interface LeagueStatus {
  type: StatusType;
  label: string;
  sublabel: string;
}

const STATUS_STYLES: Record<StatusType, { bg: string; border: string; text: string }> = {
  LIVE:       { bg: 'rgba(239,68,68,0.15)',   border: '#EF4444', text: '#EF4444' },
  URGENT:     { bg: 'rgba(249,115,22,0.15)',  border: '#F97316', text: '#F97316' },
  TO_DO:      { bg: 'rgba(234,179,8,0.15)',   border: '#EAB308', text: '#EAB308' },
  UP_TO_DATE: { bg: 'rgba(16,185,129,0.15)',  border: '#10B981', text: '#10B981' },
};

// Retourne la clé de groupement de la journée d'un événement
const matchdayKey = (e: EventDetail): string => {
  if (e.matchday != null) return `md:${e.matchday}`;
  if (e.round) return `r:${e.round}`;
  const d = new Date(e.startsAt);
  const jan1 = new Date(d.getFullYear(), 0, 1);
  const week = Math.ceil(((d.getTime() - jan1.getTime()) / 86400000 + jan1.getDay() + 1) / 7);
  return `w:${d.getFullYear()}-${week}`;
};

const journeeLabel = (e: EventDetail): string => {
  if (e.matchday != null) return `J${e.matchday}`;
  if (e.round) return e.round.slice(0, 14);
  return '';
};

const getLeagueStatus = (
  league: League,
  events: EventDetail[],
  predictedIds: Set<string>,
): LeagueStatus => {
  const compIds = new Set((league.competitions ?? []).map(lc => lc.competitionId));
  const threeHoursAgo = Date.now() - 3 * 3600 * 1000;
  const mine = events.filter(e =>
    compIds.has(e.competition.id) &&
    (e.status !== 'SCHEDULED' || new Date(e.startsAt).getTime() > threeHoursAgo)
  );

  if (mine.length === 0) {
    return { type: 'UP_TO_DATE', label: '✓ À JOUR', sublabel: 'Aucun match à venir' };
  }

  // ── Trouver la journée active ───────────────────────────────────────────────
  // 1. Si des matchs sont en cours → c'est la journée active
  // 2. Sinon → journée du prochain match SCHEDULED
  const liveEvents = mine.filter(e => e.status === 'LIVE');
  let activeKey: string | null = null;

  if (liveEvents.length > 0) {
    // Trier pour prendre la journée du premier match live (plus tôt)
    const sorted = [...liveEvents].sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime());
    activeKey = matchdayKey(sorted[0]);
  } else {
    const nextScheduled = mine
      .filter(e => e.status === 'SCHEDULED')
      .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime());
    if (nextScheduled.length > 0) {
      activeKey = matchdayKey(nextScheduled[0]);
    }
  }

  if (!activeKey) {
    return { type: 'UP_TO_DATE', label: '✓ À JOUR', sublabel: 'Saison terminée' };
  }

  // ── Tous les événements de la journée active ────────────────────────────────
  const matchdayEvents = mine.filter(e => matchdayKey(e) === activeKey);
  const firstEvent = [...matchdayEvents].sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime())[0];
  const jLabel = firstEvent ? journeeLabel(firstEvent) : '';

  // La journée est-elle déjà démarrée ? (au moins un match live, terminé, ou dont l'heure est passée)
  const matchdayStarted = matchdayEvents.some(
    e => e.status === 'LIVE' || e.status === 'FINISHED' || new Date(e.startsAt).getTime() <= Date.now(),
  );

  // Matchs SCHEDULED non encore pronostiqués dans cette journée
  const scheduledEvents = matchdayEvents.filter(e => e.status === 'SCHEDULED');
  const unpredicted = scheduledEvents.filter(e => !predictedIds.has(e.id));

  // ── Règles de statut ────────────────────────────────────────────────────────

  // Tous pronostiqués → À JOUR
  if (unpredicted.length === 0) {
    // Si en plus des matchs sont live, on affiche les scores
    if (liveEvents.length > 0) {
      const scores = liveEvents
        .map(e => { const r = e.result as any; return r?.homeScore != null ? `${r.homeScore}-${r.awayScore}` : null; })
        .filter(Boolean);
      return {
        type: 'LIVE',
        label: '🔴 EN DIRECT',
        sublabel: scores.length > 0 ? scores.join('  ') : `${liveEvents.length} match${liveEvents.length > 1 ? 's' : ''}`,
      };
    }
    return { type: 'UP_TO_DATE', label: '✓ À JOUR', sublabel: jLabel ? `${jLabel} — Pronostics faits` : 'Pronostics faits' };
  }

  // Il reste des pronostics à faire
  const n = unpredicted.length;
  const missing = `${n} pronostic${n > 1 ? 's' : ''} manquant${n > 1 ? 's' : ''}`;
  const sublabelUrgent = jLabel ? `${jLabel} — ${missing}` : missing;

  // Journée déjà démarrée → URGENT
  if (matchdayStarted) {
    return { type: 'URGENT', label: '⚡ URGENT', sublabel: sublabelUrgent };
  }

  // Prochain match non pronostiqué < 24h → URGENT
  const nextUnpredicted = [...unpredicted].sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime())[0];
  const hoursUntil = (new Date(nextUnpredicted.startsAt).getTime() - Date.now()) / 3600000;

  if (hoursUntil < 24) {
    return { type: 'URGENT', label: '⚡ URGENT', sublabel: sublabelUrgent };
  }

  // Sinon → À FAIRE
  const sublabelTodo = jLabel
    ? `${jLabel} — ${missing}`
    : missing;
  return { type: 'TO_DO', label: '📋 À FAIRE', sublabel: sublabelTodo };
};

// ── NavLink ────────────────────────────────────────────────────────────────────

const NavLink: React.FC<{
  icon: string; label: string; active?: boolean; onPress?: () => void;
}> = ({ icon, label, active = false, onPress }) => (
  <TouchableOpacity style={[styles.navItem, active && styles.navItemActive]} onPress={onPress} activeOpacity={0.7}>
    <Text style={styles.navIcon}>{icon}</Text>
    <Text style={[styles.navLabel, active && styles.navLabelActive]}>{label}</Text>
  </TouchableOpacity>
);

// ── League card ────────────────────────────────────────────────────────────────

const LeagueCard: React.FC<{
  league: League;
  status: LeagueStatus;
  onPress: () => void;
}> = ({ league, status, onPress }) => {
  const st = STATUS_STYLES[status.type];

  // Unique sport icons from competitions
  const sportSet = new Set<string>();
  (league.competitions ?? []).forEach(lc => {
    const slug = lc.competition.sport.slug;
    if (sportIcons[slug]) sportSet.add(slug);
  });
  const icons = [...sportSet];

  return (
    <TouchableOpacity style={styles.leagueCard} onPress={onPress} activeOpacity={0.75}>
      {/* Left accent */}
      <View style={[styles.cardAccent, { backgroundColor: st.border }]} />

      <View style={styles.cardBody}>
        {/* Top row: name + type badge */}
        <View style={styles.cardTopRow}>
          <Text style={styles.leagueName} numberOfLines={1}>{league.name}</Text>
          <View style={[styles.typeBadge, league.type === 'PUBLIC' ? styles.badgePublic : styles.badgePrivate]}>
            <Text style={styles.typeBadgeText}>{league.type === 'PUBLIC' ? 'Public' : 'Privée'}</Text>
          </View>
        </View>

        {/* Sport icons */}
        {icons.length > 0 && (
          <View style={styles.sportIconsRow}>
            {icons.map(slug => (
              <View key={slug} style={styles.sportIconChip}>
                <Text style={styles.sportIconText}>{sportIcons[slug]}</Text>
              </View>
            ))}
            {(league.competitions ?? []).length > 0 && (
              <Text style={styles.competitionsCount}>
                {league.competitions!.length} compétition{league.competitions!.length > 1 ? 's' : ''}
              </Text>
            )}
          </View>
        )}

        {/* Status badge */}
        <View style={[styles.statusBadge, { backgroundColor: st.bg, borderColor: st.border }]}>
          <Text style={[styles.statusLabel, { color: st.text }]}>{status.label}</Text>
          <Text style={[styles.statusSublabel, { color: st.text }]}>{status.sublabel}</Text>
        </View>
      </View>

      {/* Arrow */}
      <Text style={[styles.cardArrow, { color: st.border }]}>›</Text>
    </TouchableOpacity>
  );
};

// ── Main screen ────────────────────────────────────────────────────────────────

const HomeScreen: React.FC = () => {
  const navigation = useNavigation<HomeNavigationProp>();
  const [userName, setUserName]   = useState('');
  const [leagues, setLeagues]         = useState<League[]>([]);
  const [events, setEvents]           = useState<EventDetail[]>([]);
  const [predictedIds, setPredictedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading]         = useState(true);
  const [refreshing, setRefreshing]   = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [user, leaguesData, eventsData, predictions] = await Promise.all([
        tokenStorage.getUser(),
        leaguesService.getMyLeagues().catch(() => [] as League[]),
        eventsService.getMyUpcomingEvents(200).catch(() => [] as EventDetail[]),
        predictionsService.getMyPredictions().catch(() => []),
      ]);
      if (user) setUserName(user.firstName || user.username || user.email?.split('@')[0] || '');
      setLeagues(leaguesData);
      setEvents(eventsData);
      setPredictedIds(new Set(predictions.map(p => p.eventId)));
    } catch {
      // keep current state
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { loadData(); }, [loadData]));

  const onRefresh = () => { setRefreshing(true); loadData(); };

  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#22D3EE" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#22D3EE" />}
        >
          {/* Header */}
          <View style={styles.heroHeader}>
            <View style={styles.headerContent}>
              <View style={styles.headerLeft}>
                <Text style={styles.welcomeLabel}>Bienvenue</Text>
                <Text style={styles.userName} numberOfLines={1}>{userName || 'Joueur'}</Text>
              </View>
              <TouchableOpacity style={styles.profileButton} onPress={() => navigation.navigate('Profile')} activeOpacity={0.7}>
                <View style={styles.profileInner}>
                  <Text style={styles.profileIcon}>👤</Text>
                </View>
              </TouchableOpacity>
            </View>
          </View>

          {/* Leagues section */}
          <View style={styles.mainContent}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>Mes Leagues</Text>
              <TouchableOpacity onPress={() => navigation.navigate('MyLeagues')}>
                <Text style={styles.seeAllText}>Gérer</Text>
              </TouchableOpacity>
            </View>

            {leagues.length === 0 ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyIcon}>👥</Text>
                <Text style={styles.emptyTitle}>Aucune league</Text>
                <Text style={styles.emptySubtitle}>Créez ou rejoignez une league pour commencer</Text>
                <View style={styles.emptyActions}>
                  <TouchableOpacity style={styles.emptyButton} onPress={() => navigation.navigate('CreateLeague')}>
                    <Text style={styles.emptyButtonText}>Créer</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[styles.emptyButton, styles.emptyButtonOutline]} onPress={() => navigation.navigate('JoinLeague')}>
                    <Text style={[styles.emptyButtonText, styles.emptyButtonOutlineText]}>Rejoindre</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <View style={styles.leaguesList}>
                {leagues.map(league => {
                  const status = getLeagueStatus(league, events, predictedIds);
                  return (
                    <LeagueCard
                      key={league.id}
                      league={league}
                      status={status}
                      onPress={() => navigation.navigate('LeagueMatchday', { leagueId: league.id, leagueName: league.name })}
                    />
                  );
                })}
              </View>
            )}
          </View>
        </ScrollView>

        {/* Bottom Navigation */}
        <View style={styles.bottomNav}>
          <View style={styles.bottomNavBar}>
            <NavLink icon="🏠" label="Accueil" active />
            <NavLink icon="🏆" label="Classements" onPress={() => navigation.navigate('Leaderboard')} />
            <NavLink icon="🔴" label="Live" onPress={() => navigation.navigate('Live')} />
            <NavLink icon="📊" label="Résultats" onPress={() => navigation.navigate('Results')} />
            <NavLink icon="👤" label="Profil" onPress={() => navigation.navigate('Profile')} />
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  container:    { flex: 1, backgroundColor: '#0F172A' },
  safeArea:     { flex: 1 },
  scrollView:   { flex: 1 },
  scrollContent: { paddingBottom: 120 },

  heroHeader: { paddingHorizontal: 24, paddingTop: 32, paddingBottom: 20 },
  headerContent: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerLeft: { flex: 1 },
  welcomeLabel: { fontSize: 13, fontWeight: '900', color: '#22D3EE', textTransform: 'uppercase', letterSpacing: 2, marginBottom: 6 },
  userName:     { fontSize: 34, fontWeight: '900', color: '#FFFFFF' },
  profileButton: {},
  profileInner: {
    width: 52, height: 52, borderRadius: 16,
    backgroundColor: '#1E293B', justifyContent: 'center', alignItems: 'center',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)',
  },
  profileIcon: { fontSize: 22 },

  mainContent:    { paddingHorizontal: 20, gap: 16 },
  sectionHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { fontSize: 20, fontWeight: '900', color: '#FFFFFF' },
  seeAllText:   { fontSize: 14, fontWeight: '600', color: '#22D3EE' },

  leaguesList: { gap: 12 },

  // League card
  leagueCard: {
    backgroundColor: '#1E293B',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
  },
  cardAccent: { width: 4, alignSelf: 'stretch' },
  cardBody:   { flex: 1, padding: 16, gap: 10 },
  cardTopRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  leagueName: { flex: 1, fontSize: 17, fontWeight: '800', color: '#FFFFFF' },
  typeBadge:  { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  badgePublic:  { backgroundColor: 'rgba(16,185,129,0.2)' },
  badgePrivate: { backgroundColor: 'rgba(139,92,246,0.2)' },
  typeBadgeText: { fontSize: 10, fontWeight: '700', color: 'rgba(255,255,255,0.6)' },

  sportIconsRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  sportIconChip: {
    width: 28, height: 28, borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.07)',
    justifyContent: 'center', alignItems: 'center',
  },
  sportIconText:    { fontSize: 15 },
  competitionsCount: { fontSize: 11, color: 'rgba(255,255,255,0.35)', marginLeft: 2 },

  statusBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    paddingHorizontal: 10, paddingVertical: 6,
    borderRadius: 8, borderWidth: 1,
    alignSelf: 'flex-start',
  },
  statusLabel:    { fontSize: 12, fontWeight: '800' },
  statusSublabel: { fontSize: 11, fontWeight: '600', opacity: 0.85 },

  cardArrow: { fontSize: 28, fontWeight: '300', paddingRight: 14 },

  // Empty state
  emptyCard: {
    backgroundColor: '#1E293B', borderRadius: 16, padding: 24,
    alignItems: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
  },
  emptyIcon:     { fontSize: 36, marginBottom: 12 },
  emptyTitle:    { fontSize: 16, fontWeight: '700', color: '#FFFFFF', marginBottom: 4 },
  emptySubtitle: { fontSize: 13, color: 'rgba(255,255,255,0.5)', textAlign: 'center' },
  emptyActions:  { flexDirection: 'row', gap: 12, marginTop: 16 },
  emptyButton:   { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 10, backgroundColor: '#22D3EE' },
  emptyButtonOutline: { backgroundColor: 'transparent', borderWidth: 1, borderColor: '#22D3EE' },
  emptyButtonText:        { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },
  emptyButtonOutlineText: { color: '#22D3EE' },

  // Bottom nav
  bottomNav: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: 'rgba(15,23,42,0.97)',
    borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.1)',
  },
  bottomNavBar: {
    flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center',
    paddingHorizontal: 24, paddingVertical: 20, gap: 8,
  },
  navItem:       { alignItems: 'center', gap: 6, paddingVertical: 8, paddingHorizontal: 8, borderRadius: 12 },
  navItemActive: { backgroundColor: 'rgba(255,255,255,0.2)' },
  navIcon:       { fontSize: 20 },
  navLabel:      { fontSize: 12, fontWeight: '700', color: 'rgba(255,255,255,0.5)' },
  navLabelActive: { color: '#FFFFFF' },
});

export default HomeScreen;
