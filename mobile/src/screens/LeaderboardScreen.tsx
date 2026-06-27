import React, { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { gamificationService } from '../services/gamification.service';
import { leaguesService } from '../services/leagues.service';
import { eventsService } from '../services/events.service';
import type { LeaderboardEntry } from '../types/gamification.types';
import type { League, LeagueMember } from '../types/league.types';
import type { CompetitionSummary } from '../types/event.types';
import { ScreenShell } from '../components/organisms/ScreenShell';
import { LeaderboardTable } from '../components/organisms/LeaderboardTable';
import { BottomNav } from '../components/organisms/BottomNav';
import { TabBar } from '../components/molecules/TabBar';
import { colors } from '../theme/colors';
import { spacing, radius } from '../theme/spacing';

type Tab = 'GLOBAL' | 'COMPETITION' | 'LEAGUE';

const TABS = [
  { key: 'GLOBAL' as Tab,      label: 'Global' },
  { key: 'COMPETITION' as Tab, label: 'Compétition' },
  { key: 'LEAGUE' as Tab,      label: 'Ma ligue' },
];

function withRanks<T extends { totalPoints: number }>(items: T[]): (T & { computedRank: number })[] {
  const sorted = [...items].sort((a, b) => b.totalPoints - a.totalPoints);
  return sorted.map((item, idx) => ({ ...item, computedRank: idx + 1 }));
}

const LeaderboardScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<any>>();
  const [activeTab, setActiveTab]               = useState<Tab>('GLOBAL');
  const [loading, setLoading]                   = useState(true);

  // Global
  const [globalEntries, setGlobalEntries]       = useState<LeaderboardEntry[]>([]);

  // Competition
  const [competitions, setCompetitions]         = useState<CompetitionSummary[]>([]);
  const [selectedComp, setSelectedComp]         = useState<CompetitionSummary | null>(null);
  const [compEntries, setCompEntries]           = useState<LeaderboardEntry[]>([]);

  // League
  const [myLeagues, setMyLeagues]               = useState<League[]>([]);
  const [selectedLeague, setSelectedLeague]     = useState<League | null>(null);
  const [leagueMembers, setLeagueMembers]       = useState<LeagueMember[]>([]);

  // ── Bootstrap data ──────────────────────────────────────────────────────────

  useEffect(() => {
    Promise.all([
      eventsService.getCompetitions().catch(() => []),
      leaguesService.getMyLeagues().catch(() => []),
    ]).then(([comps, leagues]) => {
      setCompetitions(comps);
      setMyLeagues(leagues);
      if (comps.length > 0) setSelectedComp(comps[0]);
      if (leagues.length > 0) setSelectedLeague(leagues[0]);
    });
  }, []);

  // ── Load per tab ─────────────────────────────────────────────────────────────

  const loadGlobal = useCallback(async () => {
    setLoading(true);
    try {
      const data = await gamificationService.getLeaderboard('GLOBAL');
      setGlobalEntries(data);
    } catch { /* keep */ } finally { setLoading(false); }
  }, []);

  const loadCompetition = useCallback(async (comp: CompetitionSummary) => {
    setLoading(true);
    try {
      const data = await gamificationService.getLeaderboard('COMPETITION', comp.id);
      setCompEntries(data);
    } catch { /* keep */ } finally { setLoading(false); }
  }, []);

  const loadLeague = useCallback(async (league: League) => {
    setLoading(true);
    try {
      const data = await leaguesService.getLeaderboard(league.id);
      setLeagueMembers(data);
    } catch { /* keep */ } finally { setLoading(false); }
  }, []);

  useEffect(() => {
    if (activeTab === 'GLOBAL')      loadGlobal();
    if (activeTab === 'COMPETITION' && selectedComp)   loadCompetition(selectedComp);
    if (activeTab === 'LEAGUE'      && selectedLeague) loadLeague(selectedLeague);
  }, [activeTab, selectedComp, selectedLeague]);

  // ── Table entries ─────────────────────────────────────────────────────────────

  const tableEntries = (() => {
    if (activeTab === 'GLOBAL') {
      return withRanks(globalEntries).map(e => ({
        userId: e.userId,
        name:   e.user.username,
        points: e.totalPoints,
        rank:   e.rank ?? e.computedRank,
      }));
    }
    if (activeTab === 'COMPETITION') {
      return withRanks(compEntries).map(e => ({
        userId: e.userId,
        name:   e.user.username,
        points: e.totalPoints,
        rank:   e.rank ?? e.computedRank,
      }));
    }
    // LEAGUE
    return withRanks(leagueMembers).map(m => ({
      userId: m.userId,
      name:   m.user.username,
      points: m.totalPoints,
      rank:   m.rank ?? m.computedRank,
    }));
  })();

  // ── Picker helpers ────────────────────────────────────────────────────────────

  const renderCompPicker = () => {
    if (competitions.length === 0) return null;
    return (
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pickerRow}>
        {competitions.map(c => (
          <TouchableOpacity
            key={c.id}
            style={[styles.chip, selectedComp?.id === c.id && styles.chipActive]}
            onPress={() => setSelectedComp(c)}
            activeOpacity={0.7}
          >
            <Text style={[styles.chipText, selectedComp?.id === c.id && styles.chipTextActive]} numberOfLines={1}>
              {c.name}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    );
  };

  const renderLeaguePicker = () => {
    if (myLeagues.length <= 1) return null;
    return (
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pickerRow}>
        {myLeagues.map(l => (
          <TouchableOpacity
            key={l.id}
            style={[styles.chip, selectedLeague?.id === l.id && styles.chipActive]}
            onPress={() => setSelectedLeague(l)}
            activeOpacity={0.7}
          >
            <Text style={[styles.chipText, selectedLeague?.id === l.id && styles.chipTextActive]} numberOfLines={1}>
              {l.name}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    );
  };

  return (
    <ScreenShell
      title="Classements"
      scrollable={false}
      bottomNav={
        <BottomNav
          activeRoute="Leaderboard"
          onNavigate={route => navigation.navigate(route as never)}
        />
      }
    >
      <TabBar tabs={TABS} activeTab={activeTab} onTabChange={tab => setActiveTab(tab as Tab)} />

      {activeTab === 'COMPETITION' && renderCompPicker()}
      {activeTab === 'LEAGUE'      && renderLeaguePicker()}

      {activeTab === 'LEAGUE' && myLeagues.length === 0 ? (
        <View style={styles.emptyWrap}>
          <Text style={styles.emptyText}>Tu n'es membre d'aucune ligue.</Text>
        </View>
      ) : (
        <LeaderboardTable entries={tableEntries} loading={loading} />
      )}
    </ScreenShell>
  );
};

const styles = StyleSheet.create({
  pickerRow: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, gap: spacing.sm },
  chip:      { paddingHorizontal: spacing.md, paddingVertical: 6, borderRadius: radius.full ?? 20, backgroundColor: colors.s3, borderWidth: 1, borderColor: colors.border },
  chipActive:     { backgroundColor: colors.cyanDim, borderColor: 'rgba(0,229,255,.3)' },
  chipText:       { fontSize: 12, fontWeight: '600', color: colors.t2 },
  chipTextActive: { color: colors.cyan, fontWeight: '700' },
  emptyWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  emptyText: { color: colors.t3, fontSize: 14 },
});

export default LeaderboardScreen;
