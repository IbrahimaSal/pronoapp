import React, { useState, useCallback, useEffect } from 'react';
import { StyleSheet, ScrollView, RefreshControl } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { predictionsService } from '../services/predictions.service';
import { ScreenShell } from '../components/organisms/ScreenShell';
import { PredictionCard } from '../components/molecules/PredictionCard';
import { TabBar } from '../components/molecules/TabBar';
import { EmptyState } from '../components/molecules/EmptyState';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import type { PredictionListItem } from '../types/prediction.types';

type RootStackParamList = {
  Profile: undefined;
  ScoringBreakdown: { item: PredictionListItem };
  Dashboard: undefined;
};

type Nav = NativeStackNavigationProp<RootStackParamList>;

const SPORT_TABS = [
  { key: '', label: 'Tous' },
  { key: 'football', label: '⚽ Football' },
  { key: 'basketball', label: '🏀 Basket' },
  { key: 'tennis', label: '🎾 Tennis' },
];

const STATUS_TABS = [
  { key: 'all', label: 'Tous' },
  { key: 'pending', label: 'En attente' },
  { key: 'won', label: 'Gagnés' },
  { key: 'lost', label: 'Ratés' },
];

type StatusTab = 'all' | 'pending' | 'won' | 'lost';

const MyPredictionsScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();

  const [statusTab, setStatusTab] = useState<StatusTab>('all');
  const [sportKey, setSportKey] = useState('');
  const [items, setItems] = useState<PredictionListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const apiStatus = (): string | undefined => {
    if (statusTab === 'pending') return 'pending';
    if (statusTab === 'won' || statusTab === 'lost') return 'scored';
    return undefined;
  };

  const filterItems = (raw: PredictionListItem[]): PredictionListItem[] => {
    if (statusTab === 'won') return raw.filter((i) => (i.pointsEarned ?? 0) > 0);
    if (statusTab === 'lost') return raw.filter((i) => i.pointsEarned === 0);
    return raw;
  };

  const load = useCallback(async (showRefreshing = false) => {
    if (showRefreshing) setRefreshing(true);
    else setLoading(true);
    try {
      const res = await predictionsService.getMyPredictionsList({
        sport: sportKey || undefined,
        status: apiStatus(),
        page: 1,
      });
      setItems(res.items);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [sportKey, statusTab]);

  useEffect(() => { load(); }, [load]);

  const displayed = filterItems(items);

  return (
    <ScreenShell
      title="Mes Pronos"
      onBack={() => navigation.goBack()}
      scrollable={false}
      noPadding
      loading={loading}
    >
      <TabBar
        tabs={SPORT_TABS}
        activeTab={sportKey}
        onTabChange={setSportKey}
        variant="pills"
      />
      <TabBar
        tabs={STATUS_TABS}
        activeTab={statusTab}
        onTabChange={(k) => setStatusTab(k as StatusTab)}
        variant="underline"
      />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => load(true)} tintColor={colors.cyan} />
        }
      >
        {displayed.length === 0 ? (
          <EmptyState
            icon="🎯"
            title="Aucun pronostic"
            subtitle="Tes pronos apparaîtront ici après ta première prédiction."
            action={{ label: 'Voir les matchs à venir', onPress: () => navigation.navigate('Dashboard') }}
          />
        ) : (
          displayed.map((item) => (
            <PredictionCard
              key={item.id}
              item={item}
              onPress={() => navigation.navigate('ScoringBreakdown', { item })}
            />
          ))
        )}
      </ScrollView>
    </ScreenShell>
  );
};

const styles = StyleSheet.create({
  scroll:  { flex: 1 },
  content: { padding: spacing.md, paddingBottom: spacing.xxl },
});

export default MyPredictionsScreen;
