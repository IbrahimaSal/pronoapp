import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors } from '../../theme/colors';
import { radius, spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import { Badge } from '../atoms/Badge';
import type { PredictionListItem } from '../../types/prediction.types';
import { formatPrediction } from '../../utils/predictionFormat';
import { formatMatchDate } from '../../utils/dateFormat';
import { translateCountry, translateCompetition } from '../../i18n';

interface PredictionCardProps {
  item:     PredictionListItem;
  onPress?: () => void;
}

const scoringBadgeVariant = (item: PredictionListItem): 'pending' | 'won' | 'lost' => {
  if (item.scoringStatus === 'SCORED') return (item.pointsEarned ?? 0) > 0 ? 'won' : 'lost';
  return 'pending';
};

const scoringBadgeLabel = (item: PredictionListItem): string => {
  if (item.scoringStatus === 'SCORED') {
    const won = (item.pointsEarned ?? 0) > 0;
    return won ? `+${item.pointsEarned} pts` : '0 pts';
  }
  return 'En attente';
};

export const PredictionCard: React.FC<PredictionCardProps> = ({ item, onPress }) => (
  <TouchableOpacity
    style={styles.card}
    onPress={onPress}
    activeOpacity={onPress ? 0.7 : 1}
    disabled={!onPress}
  >
    <View style={styles.header}>
      <Text style={styles.competition} numberOfLines={1}>{translateCompetition(item.fixture.competitionName)}</Text>
      <Text style={styles.date}>{formatMatchDate(item.fixture.scheduledAt)}</Text>
    </View>

    <View style={styles.teams}>
      <Text style={styles.team} numberOfLines={1}>{translateCountry(item.fixture.homeTeam)}</Text>
      {item.fixture.homeScore != null && item.fixture.awayScore != null ? (
        <View style={styles.scoreBox}>
          <Text style={styles.score}>{item.fixture.homeScore} – {item.fixture.awayScore}</Text>
        </View>
      ) : (
        <Text style={styles.vs}>VS</Text>
      )}
      <Text style={[styles.team, styles.teamRight]} numberOfLines={1}>{translateCountry(item.fixture.awayTeam)}</Text>
    </View>

    <View style={styles.footer}>
      <View style={styles.pronoRow}>
        <Text style={styles.pronoLabel}>Mon prono :</Text>
        <Text style={styles.pronoValue}>{formatPrediction(item)}</Text>
      </View>
      <Badge label={scoringBadgeLabel(item)} variant={scoringBadgeVariant(item)} />
    </View>

    {item.scoringStatus === 'SCORED' && onPress && (
      <Text style={styles.hint}>Voir le détail →</Text>
    )}
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  card:       { backgroundColor: colors.s2, borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.sm, borderWidth: 1, borderColor: colors.border, gap: spacing.sm },
  header:     { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  competition:{ ...typography.caption, color: colors.t3, flex: 1 },
  date:       { ...typography.caption, color: colors.t3 },
  teams:      { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  team:       { ...typography.body, color: colors.t1, fontWeight: '700', flex: 1 },
  teamRight:  { textAlign: 'right' },
  scoreBox:   { backgroundColor: colors.s3, borderRadius: radius.sm, paddingVertical: 3, paddingHorizontal: spacing.sm, borderWidth: 1, borderColor: colors.borderL },
  score:      { ...typography.mono, color: colors.cyan },
  vs:         { ...typography.monoSm, color: colors.t3 },
  footer:     { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  pronoRow:   { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  pronoLabel: { ...typography.caption, color: colors.t2 },
  pronoValue: { ...typography.caption, color: colors.t1, fontWeight: '700' },
  hint:       { ...typography.caption, color: colors.cyan, textAlign: 'right' },
});
