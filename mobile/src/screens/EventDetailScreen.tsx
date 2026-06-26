import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { eventsService } from '../services/events.service';
import { predictionsService, LeagueWithPredictions } from '../services/predictions.service';
import { liveService, LiveScore } from '../services/live.service';
import type { EventDetail } from '../types/event.types';
import type { Prediction, BreakdownEntry } from '../types/prediction.types';
import { colors } from '../theme/colors';
import { spacing, radius } from '../theme/spacing';
import { TeamFlag } from '../components/atoms/TeamFlag';
import { BackButton } from '../components/atoms';

const SAFE_EDGES = ['top', 'left', 'right'] as const;

function formatDateLong(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).toUpperCase();
}
function formatTime(dateStr: string): string {
  return new Date(dateStr).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
}

// ─── Hero match header ────────────────────────────────────────────────────────

const MatchHero: React.FC<{ event: EventDetail }> = ({ event }) => {
  const isLive     = event.status === 'LIVE';
  const isFinished = event.status === 'FINISHED';
  const hasScore   = event.homeScore != null && event.awayScore != null;

  let statusLabel = `À VENIR · ${formatDateLong(event.startsAt)} · ${formatTime(event.startsAt)}`;
  let statusColor = colors.cyan;
  if (isLive) {
    statusLabel = event.minute != null
      ? `🔴 LIVE · ${event.minute}'`
      : event.period === 'PAUSED' ? `🔴 LIVE · MI-TEMPS` : `🔴 LIVE`;
    statusColor = colors.red;
  } else if (isFinished) {
    statusLabel = `TERMINÉ · ${formatDateLong(event.startsAt)}`;
    statusColor = colors.t2;
  }

  return (
    <View style={styles.hero}>
      <View style={styles.heroTeamsRow}>
        <View style={styles.heroTeam}>
          <TeamFlag logoUrl={event.homeCompetitor.logoUrl} name={event.homeCompetitor.name} width={56} height={38} />
          <Text style={styles.heroTeamName} numberOfLines={2}>{event.homeCompetitor.name}</Text>
        </View>
        <View style={styles.heroScoreBox}>
          {hasScore ? (
            <Text style={styles.heroScore}>{event.homeScore} – {event.awayScore}</Text>
          ) : (
            <Text style={styles.heroScorePending}>– vs –</Text>
          )}
        </View>
        <View style={styles.heroTeam}>
          <TeamFlag logoUrl={event.awayCompetitor.logoUrl} name={event.awayCompetitor.name} width={56} height={38} />
          <Text style={styles.heroTeamName} numberOfLines={2}>{event.awayCompetitor.name}</Text>
        </View>
      </View>
      <Text style={[styles.heroStatus, { color: statusColor }]} numberOfLines={2}>{statusLabel}</Text>
    </View>
  );
};

// ─── Mon prono : breakdown ─────────────────────────────────────────────────────

const MyPredictionTab: React.FC<{
  event: EventDetail;
  prediction: Prediction | null;
  onPredictNow: () => void;
}> = ({ event, prediction, onPredictNow }) => {
  const isFinished = event.status === 'FINISHED';
  const canPredict = event.status === 'SCHEDULED' && new Date(event.startsAt) > new Date();

  if (!prediction) {
    return (
      <View style={styles.tabContent}>
        <View style={styles.emptyPrediction}>
          <Text style={styles.emptyPredictionIcon}>📋</Text>
          <Text style={styles.emptyPredictionText}>Tu n'as pas pronostiqué ce match</Text>
          {canPredict && (
            <TouchableOpacity style={styles.predictBtn} onPress={onPredictNow} activeOpacity={0.7}>
              <Text style={styles.predictBtnText}>⚡ Pronostiquer maintenant</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  }

  const predHome = prediction.prediction.homeScore;
  const predAway = prediction.prediction.awayScore;
  const breakdown = (prediction.breakdown as unknown as BreakdownEntry[]) ?? [];

  return (
    <View style={styles.tabContent}>
      <Text style={styles.predictionLabel}>
        Score prédit : <Text style={styles.predictionScore}>{predHome} – {predAway}</Text>
      </Text>

      {breakdown.length > 0 ? (
        <View style={styles.breakdownCard}>
          {breakdown.map((entry, idx) => (
            <View key={`${entry.ruleKey}-${idx}`} style={styles.breakdownItem}>
              <Text style={[styles.breakdownLabel, { color: entry.satisfied ? colors.t1 : colors.t3 }]}>
                {entry.satisfied ? '✅' : '❌'} {entry.label}
              </Text>
              <Text style={[styles.breakdownPoints, { color: entry.satisfied ? colors.green : colors.t3 }]}>
                {entry.satisfied ? `+${entry.points}` : `+0`} pts
              </Text>
            </View>
          ))}
          {prediction.oddsMultiplier != null && (
            <View style={styles.breakdownItem}>
              <Text style={[styles.breakdownLabel, { color: colors.t1 }]}>
                × Multiplicateur cote
              </Text>
              <Text style={[styles.breakdownPoints, { color: colors.cyan }]}>
                ×{Number(prediction.oddsMultiplier).toFixed(1)}
              </Text>
            </View>
          )}
        </View>
      ) : !isFinished ? (
        <View style={styles.pendingNote}>
          <Text style={styles.pendingNoteText}>
            ℹ️ Points calculés après le coup d'envoi final
          </Text>
        </View>
      ) : null}

      {isFinished && prediction.pointsEarned != null && (
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>TOTAL</Text>
          <Text style={styles.totalPoints}>{prediction.pointsEarned} pts 🏆</Text>
        </View>
      )}
    </View>
  );
};

// ─── League tab : pronos des autres ────────────────────────────────────────────

const LeagueTab: React.FC<{
  league: LeagueWithPredictions;
  kickoffPassed: boolean;
}> = ({ league, kickoffPassed }) => (
  <View style={styles.tabContent}>
    <Text style={styles.leagueTitle}>{league.leagueName} · {league.members.length} membres</Text>
    {!kickoffPassed && (
      <View style={styles.lockedNote}>
        <Text style={styles.lockedNoteText}>🔒 Les pronos s'affichent après le coup d'envoi</Text>
      </View>
    )}
    {league.members.map((m, idx) => {
      const isMe   = m.isMe;
      const rank   = idx + 1;
      const medal  = rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : null;
      const initial = (m.displayName || '?').charAt(0).toUpperCase();

      return (
        <View key={m.userId} style={[styles.memberRow, isMe && styles.memberRowMe]}>
          <View style={styles.memberAvatar}><Text style={styles.memberAvatarText}>{initial}</Text></View>
          <View style={styles.memberInfo}>
            <Text style={styles.memberName}>
              {m.displayName}{isMe ? ' (moi)' : ''}
            </Text>
            <Text style={styles.memberProno}>
              {m.prediction
                ? `${m.prediction.homeScore} – ${m.prediction.awayScore}`
                : m.revealed ? '— Non joué' : '🔒 Caché'}
            </Text>
          </View>
          <View style={styles.memberRight}>
            <Text style={[styles.memberPoints, !m.prediction && styles.memberPointsMuted]}>
              {m.pointsEarned != null ? `${m.pointsEarned} pts` : '—'}
            </Text>
            {medal && <Text style={styles.memberMedal}>{medal} {rank}er</Text>}
          </View>
        </View>
      );
    })}
  </View>
);

// ─── Main screen ──────────────────────────────────────────────────────────────

const EventDetailScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<any>>();
  const route = useRoute<any>();
  const { eventId } = route.params as { eventId: string };

  const [event, setEvent] = useState<EventDetail | null>(null);
  const [myPrediction, setMyPrediction] = useState<Prediction | null>(null);
  const [leagues, setLeagues] = useState<LeagueWithPredictions[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTabIdx, setActiveTabIdx] = useState(0);
  const [liveScore, setLiveScore] = useState<LiveScore | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [eventData, prediction, leaguesData] = await Promise.all([
        eventsService.getEventDetail(eventId),
        predictionsService.getFixturePrediction(eventId).catch(() => null),
        predictionsService.getLeaguesForFixture(eventId).catch(() => ({ leagues: [] })),
      ]);
      setEvent(eventData);
      setMyPrediction(prediction);
      setLeagues(leaguesData.leagues);
    } catch (e) {
      console.error('Failed to load match detail:', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [eventId]);

  useEffect(() => { loadData(); }, [loadData]);

  useEffect(() => {
    if (!event || event.status !== 'LIVE') return;
    const unsubscribe = liveService.subscribeToMatch(eventId, setLiveScore);
    return () => {
      unsubscribe();
      liveService.unsubscribeFromMatch(eventId);
    };
  }, [event?.status, eventId]);

  const displayedEvent = useMemo<EventDetail | null>(() => {
    if (!event) return null;
    if (!liveScore || event.status !== 'LIVE') return event;
    return {
      ...event,
      homeScore: parseInt(liveScore.homeScore, 10),
      awayScore: parseInt(liveScore.awayScore, 10),
      minute:    liveScore.minute ? parseInt(liveScore.minute, 10) : event.minute,
      period:    liveScore.period ?? event.period,
    };
  }, [event, liveScore]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadData();
  }, [loadData]);

  const kickoffPassed = useMemo(
    () => displayedEvent ? new Date() >= new Date(displayedEvent.startsAt) : false,
    [displayedEvent],
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.safe} edges={SAFE_EDGES}>
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.cyan} />
        </View>
      </SafeAreaView>
    );
  }

  if (!displayedEvent) {
    return (
      <SafeAreaView style={styles.safe} edges={SAFE_EDGES}>
        <View style={styles.centered}>
          <Text style={styles.emptyText}>Match introuvable</Text>
        </View>
      </SafeAreaView>
    );
  }

  // Tabs : "Mon prono" + 1 onglet par league
  const tabs: { label: string; render: () => React.ReactNode }[] = [
    {
      label: 'Mon prono',
      render: () => (
        <MyPredictionTab
          event={displayedEvent}
          prediction={myPrediction}
          onPredictNow={() => navigation.navigate('PredictionForm', {
            eventId:       displayedEvent.id,
            sportSlug:     displayedEvent.sportSlug,
            homeTeam:      displayedEvent.homeCompetitor.name,
            awayTeam:      displayedEvent.awayCompetitor.name,
            startsAt:      displayedEvent.startsAt,
            competitionId: displayedEvent.competition?.id,
          })}
        />
      ),
    },
    ...leagues.map(l => ({
      label: l.leagueName.length > 12 ? l.leagueName.slice(0, 12) + '…' : l.leagueName,
      render: () => <LeagueTab league={l} kickoffPassed={kickoffPassed} />,
    })),
  ];

  return (
    <SafeAreaView style={styles.safe} edges={SAFE_EDGES}>
      <View style={styles.header}>
        <BackButton onPress={() => navigation.goBack()} />
        <Text style={styles.headerTitle} numberOfLines={1}>
          {event.homeCompetitor.name} vs {event.awayCompetitor.name}
        </Text>
        <BackButton onPress={() => navigation.goBack()} invisible />
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.cyan} />}
      >
        <MatchHero event={displayedEvent} />

        {/* Tab bar */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabBar}
        >
          {tabs.map((t, idx) => (
            <TouchableOpacity
              key={`${t.label}-${idx}`}
              style={[styles.tab, activeTabIdx === idx && styles.tabActive]}
              onPress={() => setActiveTabIdx(idx)}
              activeOpacity={0.7}
            >
              <Text style={[styles.tabText, activeTabIdx === idx && styles.tabTextActive]}>{t.label}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {tabs[activeTabIdx]?.render()}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe:     { flex: 1, backgroundColor: colors.bg },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: spacing.lg },
  emptyText:{ color: colors.t2 },

  header:      { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingVertical: spacing.md, gap: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  headerTitle: { flex: 1, fontSize: 16, fontWeight: '700', color: colors.t1, textAlign: 'center' },

  scrollContent: { paddingBottom: spacing.xl },

  // Hero
  hero: { backgroundColor: colors.s3, paddingVertical: spacing.lg, paddingHorizontal: spacing.lg, margin: spacing.lg, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, alignItems: 'center' },
  heroTeamsRow: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', width: '100%', marginBottom: spacing.md },
  heroTeam: { alignItems: 'center', flex: 1, gap: spacing.sm },
  heroTeamName: { fontSize: 14, fontWeight: '700', color: colors.t1, textAlign: 'center' },
  heroScoreBox: { paddingHorizontal: spacing.md, minWidth: 80, alignItems: 'center' },
  heroScore: { fontSize: 32, fontWeight: '900', color: colors.t1 },
  heroScorePending: { fontSize: 16, color: colors.t3 },
  heroStatus: { fontSize: 12, fontWeight: '700', letterSpacing: 0.5, textAlign: 'center' },

  // Tabs
  tabBar: { paddingHorizontal: spacing.lg, gap: spacing.sm, paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border },
  tab: { paddingHorizontal: spacing.md, paddingVertical: 8, borderBottomWidth: 2, borderBottomColor: 'transparent' },
  tabActive: { borderBottomColor: colors.cyan },
  tabText: { fontSize: 13, fontWeight: '600', color: colors.t2 },
  tabTextActive: { color: colors.cyan, fontWeight: '700' },

  tabContent: { padding: spacing.lg, gap: spacing.md },

  // Mon prono
  emptyPrediction: { alignItems: 'center', paddingVertical: spacing.xl, gap: spacing.md },
  emptyPredictionIcon: { fontSize: 32 },
  emptyPredictionText: { fontSize: 14, color: colors.t2, textAlign: 'center' },
  predictBtn: { backgroundColor: colors.cyan, paddingHorizontal: spacing.lg, paddingVertical: 12, borderRadius: radius.md, marginTop: spacing.sm },
  predictBtnText: { color: colors.bg, fontWeight: '700', fontSize: 13 },

  predictionLabel: { fontSize: 13, color: colors.t2 },
  predictionScore: { color: colors.cyan, fontWeight: '700' },

  breakdownCard: { backgroundColor: colors.s3, borderRadius: radius.md, padding: spacing.md, borderWidth: 1, borderColor: colors.border },
  breakdownItem: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border },
  breakdownLabel: { fontSize: 13, flex: 1 },
  breakdownPoints: { fontSize: 13, fontWeight: '700' },

  pendingNote: { padding: spacing.md, backgroundColor: colors.s3, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border },
  pendingNoteText: { fontSize: 12, color: colors.t2, textAlign: 'center' },

  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: spacing.md, backgroundColor: colors.cyanDim, borderRadius: radius.md, borderWidth: 1, borderColor: colors.cyanBorder, marginTop: spacing.sm },
  totalLabel: { fontSize: 14, fontWeight: '700', color: colors.cyan },
  totalPoints: { fontSize: 16, fontWeight: '900', color: colors.cyan },

  // League tab
  leagueTitle: { fontSize: 13, color: colors.t2, fontWeight: '700', marginBottom: spacing.sm },
  lockedNote: { padding: spacing.md, backgroundColor: colors.orangeDim, borderRadius: radius.md, borderWidth: 1, borderColor: colors.orangeBorder },
  lockedNoteText: { fontSize: 12, color: colors.orange, textAlign: 'center', fontStyle: 'italic' },
  memberRow: { flexDirection: 'row', alignItems: 'center', padding: spacing.md, backgroundColor: colors.s3, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, gap: spacing.md },
  memberRowMe: { borderColor: colors.cyan, backgroundColor: colors.cyanDim },
  memberAvatar: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  memberAvatarText: { fontSize: 14, fontWeight: '800', color: colors.t1 },
  memberInfo: { flex: 1 },
  memberName: { fontSize: 13, fontWeight: '700', color: colors.t1 },
  memberProno: { fontSize: 11, color: colors.t2, marginTop: 2 },
  memberRight: { alignItems: 'flex-end' },
  memberPoints: { fontSize: 14, fontWeight: '800', color: colors.cyan },
  memberPointsMuted: { color: colors.t3 },
  memberMedal: { fontSize: 10, color: colors.t2, marginTop: 2 },
});

export default EventDetailScreen;
