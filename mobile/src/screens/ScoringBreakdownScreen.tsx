import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { formatPrediction } from '../utils/predictionFormat';
import type { PredictionListItem, BreakdownEntry } from '../types/prediction.types';

type RootStackParamList = {
  ScoringBreakdown: { item: PredictionListItem };
};

type Nav = NativeStackNavigationProp<RootStackParamList>;

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('fr-FR', {
    day: 'numeric', month: 'long', year: 'numeric',
  });

const RuleRow: React.FC<{ entry: BreakdownEntry }> = ({ entry }) => (
  <View style={[styles.ruleRow, entry.satisfied && styles.ruleRowSatisfied]}>
    <Text style={styles.ruleIcon}>{entry.satisfied ? '✅' : '❌'}</Text>
    <Text style={styles.ruleLabel} numberOfLines={2}>{entry.label}</Text>
    <Text style={[styles.rulePoints, entry.satisfied && styles.rulePointsGreen]}>
      {entry.satisfied && entry.points > 0 ? `+${entry.points}` : entry.points}
    </Text>
  </View>
);

const ScoringBreakdownScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const { item } = useRoute<any>().params as { item: PredictionListItem };

  const breakdown: BreakdownEntry[] = item.breakdown ?? [];
  const { base: baseRules, bonus: bonusRules, multiplier: multiplierRules, penalty: penaltyRules } =
    breakdown.reduce(
      (acc, e) => {
        if (e.ruleKey.startsWith('BONUS')) acc.bonus.push(e);
        else if (e.ruleKey.startsWith('PENALTY')) acc.penalty.push(e);
        else if (e.ruleKey.startsWith('MULTI')) acc.multiplier.push(e);
        else acc.base.push(e);
        return acc;
      },
      { base: [] as BreakdownEntry[], bonus: [] as BreakdownEntry[], multiplier: [] as BreakdownEntry[], penalty: [] as BreakdownEntry[] },
    );

  const hasDetail = breakdown.length > 0;

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Text style={styles.backText}>{'←'}</Text>
          </TouchableOpacity>
          <Text style={styles.title}>Détail des points</Text>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.matchCard}>
            <Text style={styles.competitionLabel}>{item.fixture.competitionName}</Text>
            <Text style={styles.matchDate}>{formatDate(item.fixture.scheduledAt)}</Text>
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
            <View style={styles.pronoRow}>
              <Text style={styles.pronoLabel}>Mon prono :</Text>
              <Text style={styles.pronoValue}>{formatPrediction(item)}</Text>
            </View>
          </View>

          <View style={styles.totalCard}>
            <Text style={styles.totalLabel}>TOTAL GAGNÉ</Text>
            <Text style={styles.totalPoints}>{item.pointsEarned ?? 0} pts</Text>
          </View>

          {!hasDetail && (
            <View style={styles.noDetailCard}>
              <Text style={styles.noDetailText}>
                Le détail règle par règle sera disponible après le calcul du score.
              </Text>
            </View>
          )}

          {baseRules.length > 0 && (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Règles de base</Text>
                <Text style={styles.sectionSubtotal}>+{item.pointsBase} pts</Text>
              </View>
              {baseRules.map((e) => <RuleRow key={e.ruleKey} entry={e} />)}
            </View>
          )}

          {bonusRules.length > 0 && (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Bonus</Text>
                <Text style={styles.sectionSubtotal}>+{item.pointsBonusMatch} pts</Text>
              </View>
              {bonusRules.map((e) => <RuleRow key={e.ruleKey} entry={e} />)}
            </View>
          )}

          {multiplierRules.length > 0 && (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Multiplicateur</Text>
                <Text style={styles.sectionSubtotal}>×{item.pointsMultiplier}</Text>
              </View>
              {multiplierRules.map((e) => <RuleRow key={e.ruleKey} entry={e} />)}
            </View>
          )}

          {penaltyRules.length > 0 && (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Pénalités</Text>
                <Text style={[styles.sectionSubtotal, styles.penaltySubtotal]}>−{item.pointsPenalty} pts</Text>
              </View>
              {penaltyRules.map((e) => <RuleRow key={e.ruleKey} entry={e} />)}
            </View>
          )}

          {/* Formula recap */}
          {hasDetail && (
            <View style={styles.formulaCard}>
              <Text style={styles.formulaTitle}>CALCUL</Text>
              <Text style={styles.formulaText}>
                ({item.pointsBase} base{item.pointsBonusMatch > 0 ? ` + ${item.pointsBonusMatch} bonus` : ''})
                {item.pointsMultiplier !== 1 ? ` × ${item.pointsMultiplier}` : ''}
                {item.pointsPenalty > 0 ? ` − ${item.pointsPenalty}` : ''}
                {' = '}
                <Text style={styles.formulaTotal}>{item.pointsEarned ?? 0} pts</Text>
              </Text>
            </View>
          )}
        </ScrollView>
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
  title:              { fontSize: 22, fontWeight: '900', color: '#FFFFFF' },
  scroll:             { flex: 1 },
  scrollContent:      { padding: 16, gap: 14, paddingBottom: 40 },

  matchCard:          { backgroundColor: '#1E293B', borderRadius: 16, padding: 16, gap: 10, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  competitionLabel:   { fontSize: 11, fontWeight: '700', color: '#64748B', textTransform: 'uppercase', letterSpacing: 0.5 },
  matchDate:          { fontSize: 12, color: 'rgba(255,255,255,0.4)' },
  teamsRow:           { flexDirection: 'row', alignItems: 'center' },
  teamName:           { flex: 1, fontSize: 15, fontWeight: '700', color: '#FFFFFF' },
  teamNameRight:      { textAlign: 'right' },
  vsText:             { fontSize: 12, color: 'rgba(255,255,255,0.3)', marginHorizontal: 10 },
  scoreBadge:         { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 8, backgroundColor: '#22D3EE', marginHorizontal: 10 },
  scoreText:          { fontSize: 15, fontWeight: '900', color: '#0F172A' },
  pronoRow:           { flexDirection: 'row', gap: 8, alignItems: 'center' },
  pronoLabel:         { fontSize: 12, color: 'rgba(255,255,255,0.4)' },
  pronoValue:         { fontSize: 13, fontWeight: '700', color: '#FFFFFF' },

  totalCard:          { backgroundColor: 'rgba(34,211,238,0.1)', borderRadius: 16, padding: 20, alignItems: 'center', borderWidth: 1, borderColor: 'rgba(34,211,238,0.3)' },
  totalLabel:         { fontSize: 11, fontWeight: '800', color: '#22D3EE', letterSpacing: 1.5, textTransform: 'uppercase' },
  totalPoints:        { fontSize: 48, fontWeight: '900', color: '#22D3EE', marginTop: 4 },

  noDetailCard:       { backgroundColor: 'rgba(245,158,11,0.08)', borderRadius: 12, padding: 14, borderWidth: 1, borderColor: 'rgba(245,158,11,0.2)' },
  noDetailText:       { fontSize: 13, color: 'rgba(255,255,255,0.5)', textAlign: 'center' },

  section:            { backgroundColor: '#1E293B', borderRadius: 14, padding: 14, gap: 8, borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)' },
  sectionHeader:      { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  sectionTitle:       { fontSize: 12, fontWeight: '800', color: '#22D3EE', textTransform: 'uppercase', letterSpacing: 0.8 },
  sectionSubtotal:    { fontSize: 13, fontWeight: '700', color: '#22D3EE' },
  penaltySubtotal:    { color: '#EF4444' },

  ruleRow:            { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6, paddingHorizontal: 8, borderRadius: 8, backgroundColor: 'rgba(239,68,68,0.05)' },
  ruleRowSatisfied:   { backgroundColor: 'rgba(34,197,94,0.06)' },
  ruleIcon:           { fontSize: 14, width: 20, textAlign: 'center' },
  ruleLabel:          { flex: 1, fontSize: 13, color: 'rgba(255,255,255,0.7)' },
  rulePoints:         { fontSize: 13, fontWeight: '700', color: 'rgba(255,255,255,0.35)', minWidth: 36, textAlign: 'right' },
  rulePointsGreen:    { color: '#22C55E' },

  formulaCard:        { backgroundColor: '#1E293B', borderRadius: 12, padding: 14, gap: 6, borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)' },
  formulaTitle:       { fontSize: 10, fontWeight: '800', color: '#64748B', letterSpacing: 1 },
  formulaText:        { fontSize: 14, color: 'rgba(255,255,255,0.6)' },
  formulaTotal:       { fontWeight: '900', color: '#22D3EE' },
});

export default ScoringBreakdownScreen;
