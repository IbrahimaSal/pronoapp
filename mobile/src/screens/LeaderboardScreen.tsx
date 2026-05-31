import React, { useEffect, useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { gamificationService } from '../services/gamification.service';
import type { LeaderboardEntry, RankingScope } from '../types/gamification.types';
import { ScreenShell } from '../components/organisms/ScreenShell';
import { LeaderboardTable } from '../components/organisms/LeaderboardTable';
import { BottomNav } from '../components/organisms/BottomNav';
import { TabBar } from '../components/molecules/TabBar';

type Tab = 'GLOBAL' | 'SPORT' | 'COMPETITION';

const TABS = [
  { key: 'GLOBAL' as Tab,      label: 'Global' },
  { key: 'SPORT' as Tab,       label: 'Par Sport' },
  { key: 'COMPETITION' as Tab, label: 'Compétition' },
];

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
    } catch {
      // keep current state
    } finally {
      setLoading(false);
    }
  };

  const tableEntries = entries.map(e => ({
    userId: e.userId,
    name:   e.user.username,
    points: e.totalPoints,
    rank:   e.rank ?? 0,
  }));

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
      <LeaderboardTable entries={tableEntries} loading={loading} />
    </ScreenShell>
  );
};

export default LeaderboardScreen;
