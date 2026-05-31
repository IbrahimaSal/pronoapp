import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { formatPrediction } from '../utils/predictionFormat';
import { formatMatchDate } from '../utils/dateFormat';
import type { PredictionListItem, BreakdownEntry } from '../types/prediction.types';
import { ScreenShell } from '../components/organisms/ScreenShell';
import { RuleRow } from '../components/molecules/RuleRow';
import { SectionHeader } from '../components/molecules/SectionHeader';
import { MatchCard, MatchStatus } from '../components/molecules/MatchCard';
import { colors } from '../theme/colors';
import { radius, spacing } from '../theme/spacing';
import { typography } from '../theme/typography';

type RootStackParamList = { ScoringBreakdown: { item: PredictionListItem } };
type Nav = NativeStackNavigationProp<RootStackParamList>;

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
  const status = item.fixture.status as MatchStatus;

  return (
    <ScreenShell title="Détail des points" onBack={() => navigation.goBack()}>
      <Text style={styles.date}>{formatMatchDate(item.fixture.scheduledAt)}</Text>

      <MatchCard
        homeTeam={item.fixture.homeTeam}
        awayTeam={item.fixture.awayTeam}
        homeScore={item.fixture.homeScore}
        awayScore={item.fixture.awayScore}
        status={status}
        competition={item.fixture.competitionName}
      />

      <View style={styles.pronoRow}>
        <Text style={styles.pronoLabel}>Mon prono :</Text>
        <Text style={styles.pronoValue}>{formatPrediction(item)}</Text>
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
          <SectionHeader label="Règles de base" sublabel={`+${item.pointsBase} pts`} />
          {baseRules.map(e => <RuleRow key={e.ruleKey} entry={e} />)}
        </View>
      )}

      {bonusRules.length > 0 && (
        <View style={styles.section}>
          <SectionHeader label="Bonus" sublabel={`+${item.pointsBonusMatch} pts`} accentColor={colors.green} />
          {bonusRules.map(e => <RuleRow key={e.ruleKey} entry={e} />)}
        </View>
      )}

      {multiplierRules.length > 0 && (
        <View style={styles.section}>
          <SectionHeader label="Multiplicateur" sublabel={`×${item.pointsMultiplier}`} accentColor={colors.purple} />
          {multiplierRules.map(e => <RuleRow key={e.ruleKey} entry={e} />)}
        </View>
      )}

      {penaltyRules.length > 0 && (
        <View style={styles.section}>
          <SectionHeader label="Pénalités" sublabel={`−${item.pointsPenalty} pts`} accentColor={colors.red} />
          {penaltyRules.map(e => <RuleRow key={e.ruleKey} entry={e} />)}
        </View>
      )}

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
    </ScreenShell>
  );
};

const styles = StyleSheet.create({
  date:        { ...typography.caption, color: colors.t3, marginBottom: spacing.xs },
  pronoRow:    { flexDirection: 'row', gap: spacing.xs, alignItems: 'center', marginBottom: spacing.md },
  pronoLabel:  { ...typography.caption, color: colors.t2 },
  pronoValue:  { ...typography.body, color: colors.t1, fontWeight: '700' },
  totalCard:   { backgroundColor: colors.cyanDim, borderRadius: radius.md, padding: spacing.xl, alignItems: 'center', borderWidth: 1, borderColor: 'rgba(0,229,255,0.3)', marginBottom: spacing.md },
  totalLabel:  { ...typography.label, color: colors.cyan, letterSpacing: 1.5, textTransform: 'uppercase' },
  totalPoints: { fontSize: 48, fontWeight: '900', color: colors.cyan, marginTop: spacing.xs },
  noDetailCard:{ backgroundColor: colors.orangeDim, borderRadius: radius.md, padding: spacing.md, borderWidth: 1, borderColor: 'rgba(245,158,11,0.3)', marginBottom: spacing.md },
  noDetailText:{ ...typography.body, color: colors.t2, textAlign: 'center' },
  section:     { backgroundColor: colors.s2, borderRadius: radius.md, padding: spacing.md, gap: spacing.xs, borderWidth: 1, borderColor: colors.border, marginBottom: spacing.md },
  formulaCard: { backgroundColor: colors.s2, borderRadius: radius.md, padding: spacing.md, gap: spacing.xs, borderWidth: 1, borderColor: colors.border, marginBottom: spacing.md },
  formulaTitle:{ ...typography.label, color: colors.t3, letterSpacing: 1 },
  formulaText: { ...typography.body, color: colors.t2 },
  formulaTotal:{ fontWeight: '900', color: colors.cyan },
});

export default ScoringBreakdownScreen;
