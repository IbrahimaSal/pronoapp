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
          colors: ['#D946EF', '#FFFFFF', '#FF1493'],
          textColor: '#FF1493',
        };
      case 'imminent':
        return {
          label: '⏰ Pronostic imminent',
          colors: ['#FF6B00', '#FFFFFF', '#FFD700'],
          textColor: '#FF8C00',
        };
      case 'done':
        return {
          label: '✓ Pronostic enregistré',
          colors: ['#00FF88', '#FFFFFF', '#00FF88'],
          textColor: '#00FF88',
        };
      default:
        return {
          label: '',
          colors: [colors.primary, '#FFFFFF', colors.secondary],
          textColor: colors.text,
        };
    }
  };

  const statusConfig = getStatusConfig();

  return (
    <TouchableOpacity 
      onPress={onPress} 
      activeOpacity={0.85} 
      style={styles.cardContainer}
    >
      <GradientBorder
        colors={statusConfig.colors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        borderRadius={16}
        borderWidth={1.5}
        glowIntensity={8}
      >
        {/* Conteneur transparent pour voir le fond spatial */}
        <View style={styles.cardInner}>
          <View style={styles.header}>
            <Text style={styles.icon}>{competition.icon}</Text>
            <Text style={styles.competitionName}>{competition.name}</Text>
            <Text style={styles.arrow}>›</Text>
          </View>

          <View style={styles.timerBadge}>
            <Text style={[styles.timerText, { color: statusConfig.textColor }]}>
              ⏱ Débute {countdown.formatted.toLowerCase()}
            </Text>
          </View>

          <View style={styles.matchContainer}>
            <Text style={styles.matchText}>
              {competition.nextMatch.homeTeam} vs {competition.nextMatch.awayTeam}
            </Text>
          </View>

          <GradientBorder
            colors={statusConfig.colors}
            borderRadius={10}
            borderWidth={1.2}
            glowIntensity={4}
            // On peut aussi mettre un fond très léger ici pour le badge
            style={{ backgroundColor: 'rgba(255, 255, 255, 0.03)' }}
          >
            <View style={styles.statusBadge}>
              <Text style={[styles.statusText, { color: statusConfig.textColor }]}>
                {statusConfig.label}
              </Text>
              <Text style={[styles.arrowSmall, { color: statusConfig.textColor }]}>›</Text>
            </View>
          </GradientBorder>

          <View style={styles.statsContainer}>
            <Text style={styles.statText}>
              👑 Rang : {competition.userRank}  |  🎯 {competition.successRate}%  |  🧠 {competition.totalPredictions} pronos
            </Text>
          </View>
        </View>
      </GradientBorder>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  cardContainer: {
    marginBottom: spacing[4],
  },
  cardInner: {
    // Fond transparent pour voir le background spatial
    backgroundColor: 'transparent',
    borderRadius: 15,
    padding: spacing[4],
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing[1],
  },
  icon: { fontSize: 18, marginRight: spacing[2] },
  competitionName: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  arrow: { fontSize: 22, color: 'rgba(255,255,255,0.4)' },
  timerBadge: { marginBottom: spacing[3] },
  timerText: { fontSize: 13, fontWeight: '500' },
  matchContainer: { marginBottom: spacing[4] },
  matchText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing[2],
  },
  statusText: { fontSize: 14, fontWeight: 'bold' },
  arrowSmall: { fontSize: 16 },
  statsContainer: {
    marginTop: spacing[3],
  },
  statText: { fontSize: 11, color: 'rgba(255,255,255,0.5)' },
});