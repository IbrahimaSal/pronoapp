import React, { useState, useEffect, useCallback, useMemo } from 'react';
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
import { useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { eventsService } from '../services/events.service';
import { predictionsService, LeagueWithPredictions } from '../services/predictions.service';
import { liveService, LiveScore } from '../services/live.service';
import type { EventDetail } from '@matchflair/shared-types/event.types';
import type { Prediction, BreakdownEntry } from '@matchflair/shared-types/prediction.types';
import { colors } from '../theme/colors';
import { spacing, radius } from '../theme/spacing';
import { TeamFlag } from '../components/atoms/TeamFlag';
import { BackButton } from '../components/atoms';
import { CompLogo } from '../components/atoms/CompLogo';
import { useAvatar } from '../contexts/AvatarContext';
import { translateCountry, translateCompetition } from '@matchflair/i18n';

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

  const kickoff = event.kickoffConfirmed === false ? 'HORAIRE À CONFIRMER' : formatTime(event.startsAt);
  let statusLabel = `À VENIR · ${formatDateLong(event.startsAt)} · ${kickoff}`;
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
          <Text style={styles.heroTeamName} numberOfLines={2}>{translateCountry(event.homeCompetitor.name)}</Text>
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
          <Text style={styles.heroTeamName} numberOfLines={2}>{translateCountry(event.awayCompetitor.name)}</Text>
        </View>
      </View>
      <Text style={[styles.heroStatus, { color: statusColor }]} numberOfLines={2}>{statusLabel}</Text>
    </View>
  );
};

// ─── Bandeau fixe "Mon prono" ──────────────────────────────────────────────────

const MyPronoBand: React.FC<{
  event:        EventDetail;
  prediction:   Prediction | null;
  onPredictNow: () => void;
}> = ({ event, prediction, onPredictNow }) => {
  const isLive      = event.status === 'LIVE';
  const isFinished  = event.status === 'FINISHED';
  const canPredict  = event.status === 'SCHEDULED' && new Date(event.startsAt) > new Date();
  const predHome    = prediction?.prediction?.homeScore;
  const predAway    = prediction?.prediction?.awayScore;
  const hasPredict  = predHome != null && predAway != null;

  if (!prediction) {
    return (
      <View style={styles.pronoBand}>
        <Text style={styles.pronoBandLabel}>MON PRONO</Text>
        <View style={styles.pronoBandRow}>
          <Text style={styles.pronoBandEmpty}>Non pronostiqué</Text>
          {canPredict && (
            <TouchableOpacity style={styles.predictBtnInline} onPress={onPredictNow} activeOpacity={0.7}>
              <Text style={styles.predictBtnInlineText}>⚡ Pronostiquer</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  }

  const renderPointsBadge = () => {
    if (isFinished && prediction.pointsEarned != null) {
      return (
        <View style={styles.pronoPtsBadge}>
          <Text style={styles.pronoPtsBadgeText}>+{prediction.pointsEarned} pts 🏆</Text>
        </View>
      );
    }
    if (isLive && prediction.pointsLive != null) {
      return (
        <View style={styles.pronoPtsBadgeLive}>
          <Text style={styles.pronoPtsBadgeLiveText}>+{prediction.pointsLive} pts ●</Text>
        </View>
      );
    }
    if (!isFinished) {
      return <Text style={styles.pronoBandPending}>ℹ️ Calcul après le match</Text>;
    }
    return null;
  };

  return (
    <View style={[styles.pronoBand, styles.pronoBandFilled]}>
      <View style={styles.pronoBandHeader}>
        <Text style={[styles.pronoBandLabel, styles.pronoBandLabelFilled]}>MON PRONO</Text>
      </View>
      <View style={styles.pronoBandRow}>
        <Text style={styles.pronoBandScore}>{hasPredict ? `${predHome} – ${predAway}` : '—'}</Text>
        {renderPointsBadge()}
      </View>
    </View>
  );
};

// ─── Avatar membre ────────────────────────────────────────────────────────────

const MEMBER_COLORS = [colors.cyan, colors.orange, colors.purple, colors.green, '#f472b6'];

const MemberAvatar: React.FC<{ avatarUrl: string | null; displayName: string; index: number; isMe: boolean }> = ({ avatarUrl, displayName, index, isMe }) => {
  const { avatarSource } = useAvatar();
  const initials = displayName
    .split(/\s+/)
    .map(w => w[0] ?? '')
    .join('')
    .slice(0, 2)
    .toUpperCase() || '?';
  const bg = MEMBER_COLORS[index % MEMBER_COLORS.length];
  if (isMe && avatarSource) {
    return <Image source={avatarSource} style={styles.memberAvatar} />;
  }
  if (avatarUrl) {
    return <Image source={{ uri: avatarUrl }} style={styles.memberAvatar} />;
  }
  return (
    <View style={[styles.memberAvatarFallback, { backgroundColor: bg }]}>
      <Text style={styles.memberAvatarInitials}>{initials}</Text>
    </View>
  );
};

// ─── League tab : classement par match avec expansion ─────────────────────────

const LeagueTab: React.FC<{
  league:        LeagueWithPredictions;
  kickoffPassed: boolean;
  isLive:        boolean;
}> = ({ league, kickoffPassed, isLive }) => {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  return (
    <View style={styles.tabContent}>
      {!kickoffPassed && (
        <View style={styles.lockedNote}>
          <Text style={styles.lockedNoteText}>🔒 Les pronos s'affichent après le coup d'envoi</Text>
        </View>
      )}
      {league.members.map((m, idx) => {
        const rank      = idx + 1;
        const medal     = rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : null;
        const isExpanded = expandedId === m.userId;
        const canExpand  = m.breakdown != null && m.breakdown.length > 0;

        return (
          <TouchableOpacity
            key={m.userId}
            style={[styles.memberCard, m.isMe && styles.memberCardMe]}
            onPress={() => canExpand && setExpandedId(isExpanded ? null : m.userId)}
            activeOpacity={canExpand ? 0.7 : 1}
          >
            {/* Collapsed row */}
            <View style={styles.memberRow}>
              <Text style={styles.memberRank}>{medal ?? rank}</Text>
              <MemberAvatar avatarUrl={m.avatarUrl} displayName={m.displayName} index={idx} isMe={m.isMe} />
              <View style={styles.memberInfo}>
                <Text style={styles.memberName}>
                  {m.displayName}
                  {m.isMe && <Text style={styles.meTag}> moi</Text>}
                </Text>
                <Text style={styles.memberProno}>
                  {m.prediction
                    ? `${m.prediction.homeScore} – ${m.prediction.awayScore}`
                    : m.revealed ? '— Pas de prono' : '🔒 Caché'}
                </Text>
              </View>
              <View style={styles.memberRight}>
                {m.pointsEarned != null ? (
                  <Text style={styles.memberPoints}>+{m.pointsEarned} pts</Text>
                ) : isLive && m.pointsLive != null ? (
                  <Text style={styles.memberPointsLive}>+{m.pointsLive} pts ●</Text>
                ) : (
                  <Text style={styles.memberPointsMuted}>—</Text>
                )}
              </View>
              {canExpand && (
                <Text style={[styles.expandChevron, isExpanded && styles.expandChevronOpen]}>▶</Text>
              )}
            </View>

            {/* Breakdown expanded */}
            {isExpanded && m.breakdown && (
              <View style={styles.breakdown}>
                {m.breakdown.map((entry, i) => (
                  <View key={`${entry.ruleKey}-${i}`} style={styles.breakdownRow}>
                    <Text style={[styles.breakdownLabel, { color: entry.satisfied ? colors.t1 : colors.t3 }]}>
                      {entry.satisfied ? '✅' : '❌'} {entry.label}
                    </Text>
                    <Text style={[styles.breakdownPts, { color: entry.satisfied ? colors.green : colors.t3 }]}>
                      {entry.satisfied ? `+${entry.points}` : '+0'} pts
                    </Text>
                  </View>
                ))}
                <View style={styles.breakdownTotal}>
                  <Text style={styles.breakdownTotalLabel}>TOTAL</Text>
                  <Text style={styles.breakdownTotalPts}>
                    {m.pointsEarned != null ? `+${m.pointsEarned} pts` : '—'}
                  </Text>
                </View>
              </View>
            )}
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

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

  // Tabs : 1 onglet par league uniquement (pas de "Mon prono")
  const isLive = displayedEvent.status === 'LIVE';
  const tabs: { label: string; render: () => React.ReactNode }[] = leagues.map(l => ({
    label: l.leagueName.length > 14 ? l.leagueName.slice(0, 14) + '…' : l.leagueName,
    render: () => <LeagueTab league={l} kickoffPassed={kickoffPassed} isLive={isLive} />,
  }));
  // Clamp si la liste de leagues a rétréci après un refresh
  const safeTabIdx = tabs.length === 0 ? 0 : Math.min(activeTabIdx, tabs.length - 1);

  return (
    <SafeAreaView style={styles.safe} edges={SAFE_EDGES}>
      <View style={styles.header}>
        <BackButton onPress={() => navigation.goBack()} />
        <Text style={styles.headerTitle} numberOfLines={1}>
          {translateCountry(event.homeCompetitor.name)} vs {translateCountry(event.awayCompetitor.name)}
        </Text>
        <CompLogo
          externalId={event.competition.externalId ?? null}
          logoUrl={event.competition.logoUrl ?? null}
          name={translateCompetition(event.competition.name)}
          size={36}
        />
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.cyan} />}
      >
        <MatchHero event={displayedEvent} />

        <MyPronoBand
          event={displayedEvent}
          prediction={myPrediction}
          onPredictNow={() => navigation.navigate('PredictionForm', {
            eventId:       displayedEvent.id,
            sportSlug:     displayedEvent.sportSlug,
            homeTeam:      translateCountry(displayedEvent.homeCompetitor.name),
            awayTeam:      translateCountry(displayedEvent.awayCompetitor.name),
            startsAt:      displayedEvent.startsAt,
            competitionId: displayedEvent.competition?.id,
          })}
        />

        {/* Tab bar leagues — masqué si aucune league */}
        {tabs.length === 0 ? null : <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabBar}
        >
          {tabs.map((t, idx) => (
            <TouchableOpacity
              key={`${t.label}-${idx}`}
              style={[styles.tab, safeTabIdx === idx && styles.tabActive]}
              onPress={() => setActiveTabIdx(idx)}
              activeOpacity={0.7}
            >
              <Text style={[styles.tabText, safeTabIdx === idx && styles.tabTextActive]}>{t.label}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>}

        {tabs[safeTabIdx]?.render()}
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

  // Bandeau Mon prono
  pronoBand:            { marginHorizontal: spacing.lg, marginBottom: spacing.md, padding: spacing.md, backgroundColor: colors.s3, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border },
  pronoBandFilled:      { backgroundColor: colors.greenDim, borderColor: 'rgba(34,197,94,.25)' },
  pronoBandHeader:      { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.xs },
  pronoBandLabel:       { fontSize: 10, fontWeight: '700', color: colors.t3, letterSpacing: 1, textTransform: 'uppercase' },
  pronoBandLabelFilled: { color: colors.green },
  pronoBandRow:         { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  pronoBandScore:       { fontSize: 18, fontWeight: '800', color: colors.t1 },
  pronoBandEmpty:       { fontSize: 13, color: colors.t3 },
  pronoBandPending:     { fontSize: 11, color: colors.t2 },
  pronoPtsBadge:        { backgroundColor: colors.green, borderRadius: radius.sm, paddingHorizontal: spacing.md, paddingVertical: spacing.xs },
  pronoPtsBadgeText:    { fontSize: 13, fontWeight: '800', color: colors.bg },
  pronoPtsBadgeLive:    { backgroundColor: colors.orangeDim, borderRadius: radius.sm, paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderWidth: 1, borderColor: colors.orangeBorder },
  pronoPtsBadgeLiveText:{ fontSize: 13, fontWeight: '800', color: colors.orange, lineHeight: 20 },
  predictBtnInline:     { backgroundColor: colors.cyan, borderRadius: radius.sm, paddingHorizontal: spacing.md, paddingVertical: spacing.xs },
  predictBtnInlineText: { fontSize: 12, fontWeight: '700', color: colors.bg },

  // League tab
  lockedNote:     { padding: spacing.md, backgroundColor: colors.orangeDim, borderRadius: radius.md, borderWidth: 1, borderColor: colors.orangeBorder, marginBottom: spacing.sm },
  lockedNoteText: { fontSize: 12, color: colors.orange, textAlign: 'center', fontStyle: 'italic' },

  memberCard:    { backgroundColor: colors.s3, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, marginBottom: spacing.sm, overflow: 'hidden' },
  memberCardMe:  { borderColor: 'rgba(0,229,255,.3)', backgroundColor: 'rgba(0,229,255,.04)' },
  memberRow:     { flexDirection: 'row', alignItems: 'center', padding: spacing.md, gap: spacing.sm },
  memberRank:    { width: 24, textAlign: 'center', fontSize: 15 },
  memberAvatar:         { width: 28, height: 28, borderRadius: 14 },
  memberAvatarFallback: { width: 28, height: 28, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
  memberAvatarInitials: { fontSize: 10, fontWeight: '800', color: colors.bg },
  memberInfo:    { flex: 1 },
  memberName:    { fontSize: 13, fontWeight: '700', color: colors.t1 },
  meTag:         { fontSize: 10, fontWeight: '700', color: colors.cyan },
  memberProno:   { fontSize: 11, color: colors.t2, marginTop: 2 },
  memberRight:   { alignItems: 'flex-end' },
  memberPoints:      { fontSize: 13, fontWeight: '800', color: colors.green },
  memberPointsLive:  { fontSize: 13, fontWeight: '800', color: colors.orange },
  memberPointsMuted: { fontSize: 13, fontWeight: '800', color: colors.t3 },
  expandChevron:     { fontSize: 9, color: colors.t3, marginLeft: spacing.xs },
  expandChevronOpen: { transform: [{ rotate: '90deg' }], color: colors.cyan },

  breakdown:         { paddingHorizontal: spacing.md, paddingBottom: spacing.md, borderTopWidth: 1, borderTopColor: colors.borderL },
  breakdownRow:      { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
  breakdownLabel:    { fontSize: 12, flex: 1 },
  breakdownPts:      { fontSize: 12, fontWeight: '700' },
  breakdownTotal:    { flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.sm, paddingTop: spacing.sm, borderTopWidth: 1, borderTopColor: colors.borderL },
  breakdownTotalLabel: { fontSize: 12, fontWeight: '700', color: colors.t1, letterSpacing: .5 },
  breakdownTotalPts:   { fontSize: 14, fontWeight: '800', color: colors.green },
});

export default EventDetailScreen;
