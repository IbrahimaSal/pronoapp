import React, { useState, useCallback, useEffect } from 'react';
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
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { predictionsService } from '../services/predictions.service';
import { formatPrediction } from '../utils/predictionFormat';
import type { PredictionListItem } from '../types/prediction.types';

type RootStackParamList = {
  Profile: undefined;
  ScoringBreakdown: { item: PredictionListItem };
  Dashboard: undefined;
};

type Nav = NativeStackNavigationProp<RootStackParamList>;

const SPORT_FILTERS = [
  { key: undefined, label: 'Tous' },
  { key: 'football', label: '⚽ Football' },
  { key: 'basketball', label: '🏀 Basket' },
  { key: 'tennis', label: '🎾 Tennis' },
];

type StatusTab = 'all' | 'pending' | 'won' | 'lost';

const STATUS_TABS: { key: StatusTab; label: string }[] = [
  { key: 'all', label: 'Tous' },
  { key: 'pending', label: 'En attente' },
  { key: 'won', label: 'Gagnés' },
  { key: 'lost', label: 'Ratés' },
];

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });

const ScoringStatusBadge: React.FC<{ item: PredictionListItem }> = ({ item }) => {
  if (item.scoringStatus === 'PENDING') {
    return (
      <View style={[styles.badge, styles.badgePending]}>
        <Text style={styles.badgeText}>⏳ En attente</Text>
      </View>
    );
  }
  if (item.scoringStatus === 'SCORED') {
    const won = (item.pointsEarned ?? 0) > 0;
    return (
      <View style={[styles.badge, won ? styles.badgeWon : styles.badgeLost]}>
        <Text style={styles.badgeText}>{won ? `✅ +${item.pointsEarned} pts` : '❌ 0 pt'}</Text>
      </View>
    );
  }
  return (
    <View style={[styles.badge, styles.badgeSkipped]}>
      <Text style={styles.badgeText}>— Annulé</Text>
    </View>
  );
};

const PredictionCard: React.FC<{ item: PredictionListItem; onPress: () => void }> = ({ item, onPress }) => (
  <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.7}>
    <View style={styles.cardHeader}>
      <Text style={styles.competitionLabel} numberOfLines={1}>{item.fixture.competitionName}</Text>
      <Text style={styles.dateLabel}>{formatDate(item.fixture.scheduledAt)}</Text>
    </View>

    <View style={styles.teamsRow}>
      <Text style={styles.teamName} numberOfLines={1}>{item.fixture.homeTeam}</Text>
      {item.fixture.homeScore != null && item.fixture.awayScore != null ? (
        <View style={styles.scoreBadge}>
          <Text style={styles.scoreText}>{item.fixture.homeScore} – {item.fixture.awayScore}</Text>
        </View>
      ) : (
        <Text style={styles.vsText}>VS</Text>
      )}
      <Text style={[styles.teamName, styles.teamNameRight]} numberOfLines={1}>{item.fixture.awayTeam}</Text>
    </View>

    <View style={styles.cardFooter}>
      <View style={styles.pronoRow}>
        <Text style={styles.pronoLabel}>Mon prono :</Text>
        <Text style={styles.pronoValue}>{formatPrediction(item)}</Text>
      </View>
      <ScoringStatusBadge item={item} />
    </View>

    {item.scoringStatus === 'SCORED' && (
      <View style={styles.detailHint}>
        <Text style={styles.detailHintText}>Voir le détail →</Text>
      </View>
    )}
  </TouchableOpacity>
);

const MyPredictionsScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();

  const [statusTab, setStatusTab] = useState<StatusTab>('all');
  const [sport, setSport] = useState<string | undefined>(undefined);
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
        sport,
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
  }, [sport, statusTab]);

  useEffect(() => {
    load();
  }, [load]);

  const displayed = filterItems(items);

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Text style={styles.backText}>{'←'}</Text>
          </TouchableOpacity>
          <Text style={styles.title}>Mes Pronos</Text>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.filterRow}
          contentContainerStyle={styles.filterRowContent}
        >
          {SPORT_FILTERS.map((f) => (
            <TouchableOpacity
              key={String(f.key)}
              style={[styles.filterChip, sport === f.key && styles.filterChipActive]}
              onPress={() => setSport(f.key)}
              activeOpacity={0.7}
            >
              <Text style={[styles.filterChipText, sport === f.key && styles.filterChipTextActive]}>
                {f.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <View style={styles.tabRow}>
          {STATUS_TABS.map((t) => (
            <TouchableOpacity
              key={t.key}
              style={[styles.tab, statusTab === t.key && styles.tabActive]}
              onPress={() => setStatusTab(t.key)}
              activeOpacity={0.7}
            >
              <Text style={[styles.tabText, statusTab === t.key && styles.tabTextActive]}>
                {t.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {loading ? (
          <View style={styles.centered}>
            <ActivityIndicator size="large" color="#22D3EE" />
          </View>
        ) : (
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={() => load(true)} tintColor="#22D3EE" />
            }
          >
            {displayed.length === 0 ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyIcon}>🎯</Text>
                <Text style={styles.emptyTitle}>Aucun pronostic</Text>
                <Text style={styles.emptySub}>Tes pronos apparaîtront ici après ta première prédiction.</Text>
                <TouchableOpacity
                  style={styles.ctaBtn}
                  onPress={() => navigation.navigate('Dashboard')}
                  activeOpacity={0.7}
                >
                  <Text style={styles.ctaBtnText}>Voir les matchs à venir</Text>
                </TouchableOpacity>
              </View>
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
        )}
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  container:          { flex: 1, backgroundColor: '#0F172A' },
  safeArea:           { flex: 1 },
  header:             { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 12 },
  backBtn:            { padding: 8 },
  backText:           { fontSize: 24, color: '#FFFFFF' },
  title:              { fontSize: 24, fontWeight: '900', color: '#FFFFFF' },
  filterRow:          { maxHeight: 44 },
  filterRowContent:   { paddingHorizontal: 16, gap: 8, alignItems: 'center' },
  filterChip:         { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.08)' },
  filterChipActive:   { backgroundColor: '#22D3EE' },
  filterChipText:     { fontSize: 13, fontWeight: '700', color: 'rgba(255,255,255,0.55)' },
  filterChipTextActive: { color: '#0F172A' },
  tabRow:             { flexDirection: 'row', paddingHorizontal: 16, paddingVertical: 10, gap: 6 },
  tab:                { flex: 1, paddingVertical: 8, borderRadius: 10, alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.06)' },
  tabActive:          { backgroundColor: 'rgba(34,211,238,0.15)', borderWidth: 1, borderColor: 'rgba(34,211,238,0.4)' },
  tabText:            { fontSize: 11, fontWeight: '700', color: 'rgba(255,255,255,0.4)' },
  tabTextActive:      { color: '#22D3EE' },
  centered:           { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scroll:             { flex: 1 },
  scrollContent:      { padding: 16, gap: 12, paddingBottom: 32 },
  card:               { backgroundColor: 'rgba(30,41,59,0.9)', borderRadius: 16, padding: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', gap: 10 },
  cardHeader:         { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  competitionLabel:   { fontSize: 11, fontWeight: '700', color: '#64748B', textTransform: 'uppercase', letterSpacing: 0.5, flex: 1 },
  dateLabel:          { fontSize: 11, color: 'rgba(255,255,255,0.4)' },
  teamsRow:           { flexDirection: 'row', alignItems: 'center' },
  teamName:           { flex: 1, fontSize: 14, fontWeight: '700', color: '#FFFFFF' },
  teamNameRight:      { textAlign: 'right' },
  vsText:             { fontSize: 11, color: 'rgba(255,255,255,0.3)', marginHorizontal: 10 },
  scoreBadge:         { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8, backgroundColor: '#22D3EE', marginHorizontal: 10 },
  scoreText:          { fontSize: 14, fontWeight: '900', color: '#0F172A' },
  cardFooter:         { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  pronoRow:           { flexDirection: 'row', gap: 6, alignItems: 'center', flex: 1 },
  pronoLabel:         { fontSize: 12, color: 'rgba(255,255,255,0.4)' },
  pronoValue:         { fontSize: 13, fontWeight: '700', color: '#FFFFFF' },
  badge:              { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  badgePending:       { backgroundColor: 'rgba(245,158,11,0.15)', borderWidth: 1, borderColor: 'rgba(245,158,11,0.3)' },
  badgeWon:           { backgroundColor: 'rgba(34,197,94,0.15)', borderWidth: 1, borderColor: 'rgba(34,197,94,0.3)' },
  badgeLost:          { backgroundColor: 'rgba(239,68,68,0.12)', borderWidth: 1, borderColor: 'rgba(239,68,68,0.25)' },
  badgeSkipped:       { backgroundColor: 'rgba(100,116,139,0.15)', borderWidth: 1, borderColor: 'rgba(100,116,139,0.3)' },
  badgeText:          { fontSize: 11, fontWeight: '700', color: '#FFFFFF' },
  detailHint:         { alignItems: 'flex-end' },
  detailHintText:     { fontSize: 11, color: '#22D3EE', fontWeight: '600' },
  emptyState:         { alignItems: 'center', paddingTop: 60, paddingHorizontal: 32, gap: 12 },
  emptyIcon:          { fontSize: 48 },
  emptyTitle:         { fontSize: 18, fontWeight: '700', color: '#FFFFFF' },
  emptySub:           { fontSize: 14, color: 'rgba(255,255,255,0.4)', textAlign: 'center' },
  ctaBtn:             { marginTop: 8, backgroundColor: '#22D3EE', borderRadius: 12, paddingVertical: 12, paddingHorizontal: 24 },
  ctaBtnText:         { fontSize: 14, fontWeight: '700', color: '#0F172A' },
});

export default MyPredictionsScreen;
