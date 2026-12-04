import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { tokenStorage } from '../utils/tokenStorage';
import { leaguesService } from '../services/leagues.service';
import { eventsService } from '../services/events.service';
import { predictionsService } from '../services/predictions.service';
import { BottomNav } from '../components/organisms/BottomNav';
import { Logo } from '../components/atoms';
import { useAvatar } from '../contexts/AvatarContext';
import { colors } from '../theme/colors';
import { spacing, radius } from '../theme/spacing';
import type { League } from '@matchflair/shared-types/league.types';
import type { EventDetail } from '@matchflair/shared-types/event.types';
import { translateRound } from '@matchflair/i18n';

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
  football: '⚽',
};

// ── Status helper ──────────────────────────────────────────────────────────────

type StatusType = 'LIVE' | 'URGENT' | 'TO_DO' | 'UP_TO_DATE';

interface LeagueStatus {
  type: StatusType;
  label: string;
  sublabel: string;
}

const STATUS_STYLES: Record<StatusType, { bg: string; border: string; text: string }> = {
  LIVE:       { bg: colors.redDim,    border: colors.red,    text: colors.red },
  URGENT:     { bg: colors.orangeDim, border: colors.orange, text: colors.orange },
  TO_DO:      { bg: colors.orangeDim, border: colors.gold,   text: colors.gold },
  UP_TO_DATE: { bg: colors.greenDim,  border: colors.green,  text: colors.green },
};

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
  if (e.round) return translateRound(e.round);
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

  const liveEvents = mine.filter(e => e.status === 'LIVE');
  let activeKey: string | null = null;

  if (liveEvents.length > 0) {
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

  const matchdayEvents = mine.filter(e => matchdayKey(e) === activeKey);
  const firstEvent = [...matchdayEvents].sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime())[0];
  const jLabel = firstEvent ? journeeLabel(firstEvent) : '';

  const matchdayStarted = matchdayEvents.some(
    e => e.status === 'LIVE' || e.status === 'FINISHED' || new Date(e.startsAt).getTime() <= Date.now(),
  );

  const scheduledEvents = matchdayEvents.filter(e => e.status === 'SCHEDULED');
  const unpredicted = scheduledEvents.filter(e => !predictedIds.has(e.id));

  if (unpredicted.length === 0) {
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

  const n = unpredicted.length;
  const missing = `${n} pronostic${n > 1 ? 's' : ''} manquant${n > 1 ? 's' : ''}`;
  const sublabelUrgent = jLabel ? `${jLabel} — ${missing}` : missing;

  if (matchdayStarted) {
    return { type: 'URGENT', label: '⚡ URGENT', sublabel: sublabelUrgent };
  }

  const nextUnpredicted = [...unpredicted].sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime())[0];
  const hoursUntil = (new Date(nextUnpredicted.startsAt).getTime() - Date.now()) / 3600000;

  if (hoursUntil < 24) {
    return { type: 'URGENT', label: '⚡ URGENT', sublabel: sublabelUrgent };
  }

  const sublabelTodo = jLabel ? `${jLabel} — ${missing}` : missing;
  return { type: 'TO_DO', label: '📋 À FAIRE', sublabel: sublabelTodo };
};

// ── League card ────────────────────────────────────────────────────────────────

const LeagueCard: React.FC<{
  league: League;
  status: LeagueStatus;
  onPress: () => void;
}> = ({ league, status, onPress }) => {
  const st = STATUS_STYLES[status.type];

  const sportSet = new Set<string>();
  (league.competitions ?? []).forEach(lc => {
    const slug = lc.competition.sport.slug;
    if (sportIcons[slug]) sportSet.add(slug);
  });
  const icons = [...sportSet];

  return (
    <TouchableOpacity style={styles.leagueCard} onPress={onPress} activeOpacity={0.75}>
      <View style={[styles.cardAccent, { backgroundColor: st.border }]} />

      <View style={styles.cardBody}>
        <View style={styles.cardTopRow}>
          <Text style={styles.leagueName} numberOfLines={1}>{league.name}</Text>
          <View style={[styles.typeBadge, league.type === 'PUBLIC' ? styles.badgePublic : styles.badgePrivate]}>
            <Text style={styles.typeBadgeText}>{league.type === 'PUBLIC' ? 'Public' : 'Privée'}</Text>
          </View>
        </View>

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

        <View style={[styles.statusBadge, { backgroundColor: st.bg, borderColor: st.border }]}>
          <Text style={[styles.statusLabel, { color: st.text }]}>{status.label}</Text>
          <Text style={[styles.statusSublabel, { color: st.text }]}>{status.sublabel}</Text>
        </View>
      </View>

      <Text style={[styles.cardArrow, { color: st.border }]}>›</Text>
    </TouchableOpacity>
  );
};

// ── Main screen ────────────────────────────────────────────────────────────────

const HomeScreen: React.FC = () => {
  const navigation = useNavigation<HomeNavigationProp>();
  const { avatarSource } = useAvatar();
  const [userName, setUserName]         = useState('');
  const [leagues, setLeagues]           = useState<League[]>([]);
  const [events, setEvents]             = useState<EventDetail[]>([]);
  const [predictedIds, setPredictedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading]           = useState(true);
  const [refreshing, setRefreshing]     = useState(false);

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
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.cyan} />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.cyan} />}
      >
        {/* Header */}
        <View style={styles.heroHeader}>
          <View style={styles.headerContent}>
            <View style={styles.headerLogo}>
              <Logo size={44} />
            </View>
            <View style={styles.headerLeft}>
              <Text style={styles.welcomeLabel}>Bienvenue</Text>
              <Text style={styles.userName} numberOfLines={1}>{userName || 'Joueur'}</Text>
            </View>
            <TouchableOpacity style={styles.profileButton} onPress={() => navigation.navigate('Profile')} activeOpacity={0.7}>
              <View style={styles.profileInner}>
                {avatarSource
                  ? <Image source={avatarSource} style={styles.profileAvatar} />
                  : <Text style={styles.profileIcon}>👤</Text>
                }
              </View>
            </TouchableOpacity>
          </View>
        </View>

        {/* Leagues section */}
        <View style={styles.mainContent}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>Mes ligues</Text>
            <TouchableOpacity onPress={() => navigation.navigate('MyLeagues')}>
              <Text style={styles.seeAllText}>Gérer</Text>
            </TouchableOpacity>
          </View>

          {leagues.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyIcon}>👥</Text>
              <Text style={styles.emptyTitle}>Aucune ligue</Text>
              <Text style={styles.emptySubtitle}>Créez ou rejoignez une ligue pour commencer</Text>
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

      <BottomNav
        activeRoute="Dashboard"
        onNavigate={route => navigation.navigate(route as never)}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe:             { flex: 1, backgroundColor: colors.bg },
  flex:             { flex: 1 },
  loadingContainer: { flex: 1, backgroundColor: colors.bg, justifyContent: 'center', alignItems: 'center' },
  scrollContent:    { paddingBottom: spacing.xl },

  heroHeader:    { paddingHorizontal: spacing.xl, paddingTop: spacing.xxl, paddingBottom: spacing.lg },
  headerContent: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerLogo:    { marginRight: spacing.md },
  headerLeft:    { flex: 1 },
  welcomeLabel:  { fontSize: 13, fontWeight: '900', color: colors.cyan, textTransform: 'uppercase', letterSpacing: 2, marginBottom: 6 },
  userName:      { fontSize: 34, fontWeight: '900', color: colors.t1 },
  profileButton: {},
  profileInner:  { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.s3, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: colors.borderL, overflow: 'hidden' },
  profileAvatar: { width: 52, height: 52 },
  profileIcon:   { fontSize: 22 },

  mainContent:      { paddingHorizontal: spacing.lg, gap: spacing.lg },
  sectionHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle:     { fontSize: 20, fontWeight: '900', color: colors.t1 },
  seeAllText:       { fontSize: 14, fontWeight: '600', color: colors.cyan },

  leaguesList: { gap: spacing.md },

  leagueCard:   { backgroundColor: colors.s3, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.border, flexDirection: 'row', alignItems: 'center', overflow: 'hidden' },
  cardAccent:   { width: 4, alignSelf: 'stretch' },
  cardBody:     { flex: 1, padding: spacing.lg, gap: 10 },
  cardTopRow:   { flexDirection: 'row', alignItems: 'center', gap: 10 },
  leagueName:   { flex: 1, fontSize: 17, fontWeight: '800', color: colors.t1 },
  typeBadge:    { paddingHorizontal: spacing.sm, paddingVertical: 3, borderRadius: radius.sm },
  badgePublic:  { backgroundColor: colors.greenDim },
  badgePrivate: { backgroundColor: colors.purpleDim },
  typeBadgeText: { fontSize: 10, fontWeight: '700', color: colors.t2 },

  sportIconsRow:      { flexDirection: 'row', alignItems: 'center', gap: 6 },
  sportIconChip:      { width: 28, height: 28, borderRadius: radius.sm, backgroundColor: colors.border, justifyContent: 'center', alignItems: 'center' },
  sportIconText:      { fontSize: 15 },
  competitionsCount:  { fontSize: 11, color: colors.t3, marginLeft: 2 },

  statusBadge:    { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: 10, paddingVertical: 6, borderRadius: radius.sm, borderWidth: 1, alignSelf: 'flex-start' },
  statusLabel:    { fontSize: 12, fontWeight: '800' },
  statusSublabel: { fontSize: 11, fontWeight: '600', opacity: 0.85 },

  cardArrow: { fontSize: 28, fontWeight: '300', paddingRight: spacing.md },

  emptyCard:            { backgroundColor: colors.s3, borderRadius: radius.lg, padding: spacing.xl, alignItems: 'center', borderWidth: 1, borderColor: colors.border },
  emptyIcon:            { fontSize: 36, marginBottom: 12 },
  emptyTitle:           { fontSize: 16, fontWeight: '700', color: colors.t1, marginBottom: 4 },
  emptySubtitle:        { fontSize: 13, color: colors.t2, textAlign: 'center' },
  emptyActions:         { flexDirection: 'row', gap: 12, marginTop: 16 },
  emptyButton:          { paddingHorizontal: spacing.lg, paddingVertical: 10, borderRadius: 10, backgroundColor: colors.cyan },
  emptyButtonOutline:   { backgroundColor: colors.transparent, borderWidth: 1, borderColor: colors.cyan },
  emptyButtonText:      { fontSize: 14, fontWeight: '700', color: colors.t1 },
  emptyButtonOutlineText: { color: colors.cyan },
});

export default HomeScreen;
