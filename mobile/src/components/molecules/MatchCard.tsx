import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors } from '../../theme/colors';
import { radius, spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import { Badge } from '../atoms/Badge';
import { LiveDot } from '../atoms/LiveDot';

export type MatchStatus = 'LIVE' | 'FINISHED' | 'SCHEDULED';

interface MatchCardProps {
  homeTeam:    string;
  awayTeam:    string;
  homeScore?:  number | null;
  awayScore?:  number | null;
  status:      MatchStatus;
  period?:     string | null;
  competition?: string;
  onPress?:    () => void;
}

const ACCENT: Record<MatchStatus, string> = {
  LIVE:      colors.red,
  FINISHED:  colors.green,
  SCHEDULED: colors.borderL,
};

const STATUS_LABEL: Record<MatchStatus, string> = {
  LIVE:      'LIVE',
  FINISHED:  'Terminé',
  SCHEDULED: 'À venir',
};

const STATUS_VARIANT = {
  LIVE:      'live',
  FINISHED:  'finished',
  SCHEDULED: 'scheduled',
} as const;

export const MatchCard: React.FC<MatchCardProps> = ({
  homeTeam, awayTeam, homeScore, awayScore,
  status, period, competition, onPress,
}) => (
  <TouchableOpacity
    style={[styles.card, { borderLeftColor: ACCENT[status] }]}
    onPress={onPress}
    activeOpacity={onPress ? 0.7 : 1}
    disabled={!onPress}
  >
    {competition && <Text style={styles.competition}>{competition}</Text>}

    <View style={styles.row}>
      <Text style={styles.team} numberOfLines={1}>{homeTeam}</Text>
      <View style={styles.scoreBox}>
        {homeScore != null && awayScore != null
          ? <Text style={styles.score}>{homeScore} – {awayScore}</Text>
          : <Text style={styles.vs}>VS</Text>
        }
      </View>
      <Text style={[styles.team, styles.teamAway]} numberOfLines={1}>{awayTeam}</Text>
    </View>

    <View style={styles.meta}>
      <Badge label={STATUS_LABEL[status]} variant={STATUS_VARIANT[status]} dot={status === 'LIVE'} />
      {status === 'LIVE' && period && <Text style={styles.period}>{period}</Text>}
    </View>
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.s2, borderRadius: radius.md,
    padding: spacing.md, marginBottom: spacing.sm,
    borderWidth: 1, borderColor: colors.border, borderLeftWidth: 3,
  },
  competition: { ...typography.caption, color: colors.t3, marginBottom: spacing.xs },
  row:         { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm },
  team:        { ...typography.body, fontWeight: '700', color: colors.t1, flex: 1 },
  teamAway:    { textAlign: 'right' },
  scoreBox: {
    backgroundColor: colors.s3, borderRadius: radius.sm,
    paddingVertical: 3, paddingHorizontal: spacing.sm,
    borderWidth: 1, borderColor: colors.borderL,
  },
  score: { ...typography.mono, color: colors.cyan },
  vs:    { ...typography.monoSm, color: colors.t3 },
  meta:  { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  period:{ ...typography.caption, color: colors.t2 },
});
