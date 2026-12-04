import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator, FlatList, ScrollView,
  StyleSheet, Text, TouchableOpacity, View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { gamificationService } from '../services/gamification.service';
import { leaguesService } from '../services/leagues.service';
import { eventsService } from '../services/events.service';
import { translateCompetition } from '@matchflair/i18n';
import type { LeaderboardEntry } from '@matchflair/shared-types/gamification.types';
import type { League, LeagueMember } from '@matchflair/shared-types/league.types';
import type { CompetitionSummary } from '@matchflair/shared-types/event.types';
import { ScreenShell } from '../components/organisms/ScreenShell';
import { LeaderboardRow } from '../components/molecules/LeaderboardRow';
import { useAvatar } from '../contexts/AvatarContext';
import { tokenStorage } from '../utils/tokenStorage';
import { CompLogo } from '../components/atoms/CompLogo';
import { BottomNav } from '../components/organisms/BottomNav';
import { TabBar } from '../components/molecules/TabBar';
import { colors } from '../theme/colors';
import { spacing, radius } from '../theme/spacing';

type Tab = 'GLOBAL' | 'LEAGUE';

const TABS = [
  { key: 'GLOBAL' as Tab, label: 'Global' },
  { key: 'LEAGUE' as Tab, label: 'Mes ligues' },
];

function rankItems<T extends { totalPoints: number }>(items: T[]) {
  return [...items]
    .sort((a, b) => b.totalPoints - a.totalPoints)
    .map((item, idx) => ({ ...item, computedRank: idx + 1 }));
}

// ─── Competition pill ─────────────────────────────────────────────────────────

const CompPill: React.FC<{
  comp:     CompetitionSummary;
  active:   boolean;
  onPress:  () => void;
}> = ({ comp, active, onPress }) => (
  <TouchableOpacity
    style={[styles.pill, active && styles.pillActive]}
    onPress={onPress}
    activeOpacity={0.7}
  >
    <CompLogo externalId={comp.externalId} logoUrl={comp.logoUrl} name={comp.name} size={22} />
    <Text style={[styles.pillLabel, active && styles.pillLabelActive]} numberOfLines={1}>
      {translateCompetition(comp.name)}
    </Text>
  </TouchableOpacity>
);

// ─── League pill ──────────────────────────────────────────────────────────────

const LeaguePill: React.FC<{
  league:   League;
  active:   boolean;
  onPress:  () => void;
}> = ({ league, active, onPress }) => (
  <TouchableOpacity
    style={[styles.pill, active && styles.pillActive]}
    onPress={onPress}
    activeOpacity={0.7}
  >
    <Text style={[styles.pillLabel, active && styles.pillLabelActive]} numberOfLines={1}>
      {league.name}
    </Text>
  </TouchableOpacity>
);

// ─── Screen ───────────────────────────────────────────────────────────────────

const LeaderboardScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<any>>();
  const { avatarSource } = useAvatar();
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>('GLOBAL');

  useEffect(() => {
    tokenStorage.getUser().then(u => { if (u?.id) setCurrentUserId(u.id); });
  }, []);
  const [listLoading, setListLoading] = useState(false);

  // Global
  const [competitions, setCompetitions]       = useState<CompetitionSummary[]>([]);
  const [selectedComp, setSelectedComp]       = useState<CompetitionSummary | null>(null);
  const [compEntries, setCompEntries]         = useState<LeaderboardEntry[]>([]);
  const [compsLoading, setCompsLoading]       = useState(true);

  // Ligues
  const [myLeagues, setMyLeagues]             = useState<League[]>([]);
  const [selectedLeague, setSelectedLeague]   = useState<League | null>(null);
  const [leagueMembers, setLeagueMembers]     = useState<LeagueMember[]>([]);
  const [leaguesLoading, setLeaguesLoading]   = useState(true);

  // ── Init competitions ────────────────────────────────────────────────────────

  useEffect(() => {
    eventsService.getCompetitions()
      .then(comps => {
        setCompetitions(comps);
        if (comps.length > 0) setSelectedComp(comps[0]);
      })
      .catch(() => {})
      .finally(() => setCompsLoading(false));
  }, []);

  // ── Init leagues ─────────────────────────────────────────────────────────────

  useEffect(() => {
    leaguesService.getMyLeagues()
      .then(leagues => {
        setMyLeagues(leagues);
        if (leagues.length > 0) setSelectedLeague(leagues[0]);
      })
      .catch(() => {})
      .finally(() => setLeaguesLoading(false));
  }, []);

  // ── Load competition ranking ─────────────────────────────────────────────────

  const loadCompRanking = useCallback(async (comp: CompetitionSummary) => {
    setListLoading(true);
    setCompEntries([]);
    try {
      const data = await gamificationService.getLeaderboard('COMPETITION', comp.id);
      setCompEntries(data);
    } catch { /* keep empty */ } finally {
      setListLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'GLOBAL' && selectedComp) loadCompRanking(selectedComp);
  }, [selectedComp, activeTab]);

  // ── Load league ranking ──────────────────────────────────────────────────────

  const loadLeagueRanking = useCallback(async (league: League) => {
    setListLoading(true);
    setLeagueMembers([]);
    try {
      const data = await leaguesService.getLeaderboard(league.id);
      setLeagueMembers(data);
    } catch { /* keep empty */ } finally {
      setListLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'LEAGUE' && selectedLeague) loadLeagueRanking(selectedLeague);
  }, [selectedLeague, activeTab]);

  // ── Render list ──────────────────────────────────────────────────────────────

  const compRows = rankItems(compEntries).map(e => ({
    userId:    e.userId,
    name:      e.user.username,
    points:    e.totalPoints,
    rank:      e.rank ?? e.computedRank,
    avatarUrl: e.user.avatarUrl ?? null,
  }));

  const leagueRows = rankItems(leagueMembers).map(m => ({
    userId:    m.userId,
    name:      m.user.username,
    points:    m.totalPoints,
    rank:      m.rank ?? m.computedRank,
    avatarUrl: m.user.avatarUrl ?? null,
  }));

  const rows = activeTab === 'GLOBAL' ? compRows : leagueRows;
  const pillsLoading = activeTab === 'GLOBAL' ? compsLoading : leaguesLoading;

  return (
    <ScreenShell
      title="Classements"
      scrollable={false}
      noPadding
      bottomNav={
        <BottomNav
          activeRoute="Leaderboard"
          onNavigate={route => navigation.navigate(route as never)}
        />
      }
    >
      <View style={styles.container}>
        <TabBar tabs={TABS} activeTab={activeTab} onTabChange={tab => setActiveTab(tab as Tab)} />

        {/* Pills selector */}
        <View style={styles.pillsContainer}>
          {pillsLoading ? (
            <ActivityIndicator color={colors.cyan} />
          ) : activeTab === 'GLOBAL' ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pillsRow}>
              {competitions.map(c => (
                <CompPill key={c.id} comp={c} active={selectedComp?.id === c.id} onPress={() => setSelectedComp(c)} />
              ))}
            </ScrollView>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pillsRow}>
              {myLeagues.length === 0
                ? <Text style={styles.emptyPills}>Tu n'es membre d'aucune ligue</Text>
                : myLeagues.map(l => (
                  <LeaguePill key={l.id} league={l} active={selectedLeague?.id === l.id} onPress={() => setSelectedLeague(l)} />
                ))}
            </ScrollView>
          )}
        </View>

        {/* Ranked list */}
        {listLoading ? (
          <View style={styles.listCenter}>
            <ActivityIndicator color={colors.cyan} size="large" />
          </View>
        ) : (
          <FlatList
            style={styles.list}
            data={rows}
            keyExtractor={r => r.userId}
            renderItem={({ item }) => {
              const isSelf = item.userId === currentUserId;
              return (
                <LeaderboardRow
                  rank={item.rank}
                  name={item.name}
                  points={item.points}
                  isCurrentUser={isSelf}
                  avatarSource={isSelf ? (avatarSource ?? undefined) : undefined}
                  avatarUrl={item.avatarUrl}
                />
              );
            }}
            contentContainerStyle={styles.listContent}
            ListEmptyComponent={<Text style={styles.empty}>Aucun joueur classé</Text>}
            showsVerticalScrollIndicator={false}
          />
        )}
      </View>
    </ScreenShell>
  );
};

const styles = StyleSheet.create({
  container:       { flex: 1 },

  pillsContainer:  { borderBottomWidth: 1, borderBottomColor: colors.border, paddingVertical: spacing.sm },
  pillsRow:        { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.md },

  pill:            { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: spacing.md, height: 36, borderRadius: 18, backgroundColor: colors.s3, borderWidth: 1, borderColor: colors.border },
  pillActive:      { backgroundColor: colors.cyanDim, borderColor: 'rgba(0,229,255,.35)' },
  pillLabel:       { fontSize: 12, fontWeight: '600', color: colors.t2 },
  pillLabelActive: { color: colors.cyan, fontWeight: '700' },

  emptyPills:  { color: colors.t3, fontSize: 13, paddingHorizontal: spacing.md },

  list:        { flex: 1 },
  listContent: { paddingHorizontal: spacing.md, paddingBottom: spacing.xxl },
  listCenter:  { flex: 1, alignItems: 'center', justifyContent: 'center' },
  empty:       { textAlign: 'center', color: colors.t3, marginTop: spacing.xxl, fontSize: 13 },
});

export default LeaderboardScreen;
