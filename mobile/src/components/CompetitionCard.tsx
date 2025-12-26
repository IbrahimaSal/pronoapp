import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { GradientBorder } from './GradientBorder';
import { Competition } from '../types/competition.types';
import { useCountdown } from '../hooks/useCountdown';
import { colors, typography, spacing } from '../theme';

interface CompetitionCardProps {
  competition: Competition;
  onPress: () => void;
}

export const CompetitionCard: React.FC<CompetitionCardProps> = ({
  competition,
  onPress,
}) => {
  const countdown = useCountdown(competition.nextMatch.startTime);

  const getStatusConfig = () => {
    switch (competition.predictionStatus) {
      case 'to_do':
        return {
          label: '⚡ Pronostic à faire',
          colors: ['#D946EF', '#FF1493', '#FF69B4'],
          bgColor: 'transparent',
          textColor: '#FF1493',
        };
      case 'imminent':
        return {
          label: '⏰ Pronostic imminent',
          colors: ['#FF6B00', '#FFA500', '#FFD700'],
          bgColor: 'transparent',
          textColor: '#FF8C00',
        };
      case 'done':
        return {
          label: '✓ Pronostic enregistré',
          colors: ['#00FF88', '#FFFFFF'],
          bgColor: 'transparent',
          textColor: '#00FF88',
        };
    }
  };

  const statusConfig = getStatusConfig();

  return (
    <GradientBorder
      colors={statusConfig.colors}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      borderRadius={16}
      borderWidth={1.5}
      style={styles.cardContainer}
    >
      <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.8}>
        {/* Header avec nom de la compétition */}
        <View style={styles.header}>
          <Text style={styles.icon}>{competition.icon}</Text>
          <Text style={styles.competitionName}>{competition.name}</Text>
          <Text style={styles.arrow}>›</Text>
        </View>

        {/* Timer */}
        <View style={styles.timerContainer}>
          <View style={styles.timerBadge}>
            <Text style={styles.timerIcon}>⏱</Text>
            <Text style={[styles.timerText, { color: statusConfig.textColor }]}>
              Débute {countdown.formatted.toLowerCase()}
            </Text>
          </View>
        </View>

        {/* Match info */}
        <View style={styles.matchContainer}>
          <View style={styles.teamRow}>
            {competition.nextMatch.homeTeamLogo && (
              <Text style={styles.teamLogo}>{competition.nextMatch.homeTeamLogo}</Text>
            )}
            <Text style={styles.matchText}>
              {competition.nextMatch.homeTeam} vs {competition.nextMatch.awayTeam}
            </Text>
          </View>
        </View>

        {/* Status badge avec bordure gradient */}
        <GradientBorder
          colors={statusConfig.colors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          borderRadius={8}
          borderWidth={1.5}
        >
          <View style={[styles.statusBadge, { backgroundColor: statusConfig.bgColor }]}>
            <Text style={[styles.statusText, { color: statusConfig.textColor }]}>
              {statusConfig.label}
            </Text>
            <Text style={styles.arrow}>›</Text>
          </View>
        </GradientBorder>

        {/* Stats footer */}
        <View style={styles.statsContainer}>
          <Text style={styles.statText}>👑 Rang : {competition.userRank}</Text>
          <Text style={styles.statSeparator}>|</Text>
          <Text style={styles.statText}>🎯 Réussite : {competition.successRate}%</Text>
          <Text style={styles.statSeparator}>|</Text>
          <Text style={styles.statText}>🧠 {competition.totalPredictions} pronostics</Text>
        </View>
      </TouchableOpacity>
    </GradientBorder>
  );
};

const styles = StyleSheet.create({
  cardContainer: {
    marginBottom: spacing[4],
  },
  card: {
    backgroundColor: '#00000060',
    borderRadius: 15,
    padding: spacing[4],
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing[3],
  },
  icon: {
    fontSize: 20,
    marginRight: spacing[2],
  },
  competitionName: {
    flex: 1,
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.semibold,
    color: colors.text,
  },
  arrow: {
    fontSize: 24,
    color: colors.textSecondary,
  },
  timerContainer: {
    marginBottom: spacing[3],
  },
  timerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'transparent',
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  timerIcon: {
    fontSize: 14,
    marginRight: spacing[2],
  },
  timerText: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.semibold,
  },
  matchContainer: {
    marginBottom: spacing[3],
  },
  teamRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  teamLogo: {
    fontSize: 24,
    marginRight: spacing[2],
  },
  matchText: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.bold,
    color: colors.text,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderRadius: 7,
    marginBottom: spacing[3],
  },
  statusText: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.semibold,
  },
  statsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  statText: {
    fontSize: typography.fontSize.xs,
    color: colors.textSecondary,
    marginRight: spacing[2],
  },
  statSeparator: {
    fontSize: typography.fontSize.xs,
    color: colors.textSecondary,
    marginRight: spacing[2],
  },
});
