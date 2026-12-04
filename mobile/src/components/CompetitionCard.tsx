import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Competition } from '@matchflair/shared-types/competition.types';
import { useCountdown } from '../hooks/useCountdown';
import { colors, typography, spacing } from '../theme';
import { translateCountry } from '@matchflair/i18n';

interface CompetitionCardProps {
  competition: Competition;
  onPress: () => void;
}

export const CompetitionCard: React.FC<CompetitionCardProps> = ({
  competition,
  onPress,
}) => {
  const countdown = useCountdown(competition.nextMatch.startTime);

  const getSportColor = () => {
    // Détermine la couleur basée sur le type de sport
    if (competition.name.toLowerCase().includes('football') || competition.name.toLowerCase().includes('ligue')) {
      return colors.football;
    } else if (competition.name.toLowerCase().includes('basket')) {
      return colors.basketball;
    } else if (competition.name.toLowerCase().includes('tennis')) {
      return colors.tennis;
    }
    return colors.secondary;
  };

  const getStatusConfig = () => {
    const sportColor = getSportColor();

    switch (competition.predictionStatus) {
      case 'to_do':
        return {
          label: 'Pronostic à faire',
          borderColor: sportColor,
          statusColor: '#FF6B00',
        };
      case 'imminent':
        return {
          label: 'Pronostic imminent',
          borderColor: sportColor,
          statusColor: '#FF8C00',
        };
      case 'done':
        return {
          label: 'Pronostic enregistré',
          borderColor: sportColor,
          statusColor: colors.success,
        };
      default:
        return {
          label: '',
          borderColor: sportColor,
          statusColor: colors.textSecondary,
        };
    }
  };

  const statusConfig = getStatusConfig();

  const getStatusIcon = () => {
    switch (competition.predictionStatus) {
      case 'to_do':
        return '⚡';
      case 'imminent':
        return '⚠️';
      case 'done':
        return '✓';
      default:
        return '';
    }
  };

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.8}
      style={[styles.cardContainer, { borderColor: statusConfig.borderColor }]}
    >
      <View style={styles.cardInner}>
        {/* Header avec countdown */}
        <View style={styles.header}>
          <View style={styles.countdownContainer}>
            <Text style={[styles.countdownText, { color: statusConfig.borderColor }]}>
              Débute dans : {countdown.formatted}
            </Text>
          </View>
          <Text style={styles.arrow}>›</Text>
        </View>

        {/* Match */}
        <View style={styles.matchContainer}>
          <Text style={styles.matchText}>
            {translateCountry(competition.nextMatch.homeTeam)} vs {translateCountry(competition.nextMatch.awayTeam)}
          </Text>
        </View>

        {/* Badge de statut */}
        {statusConfig.label && (
          <View style={[styles.statusBadge, {
            backgroundColor: `${statusConfig.statusColor}20`,
            borderColor: statusConfig.statusColor
          }]}>
            <Text style={[styles.statusText, { color: statusConfig.statusColor }]}>
              {getStatusIcon()} {statusConfig.label}
            </Text>
            <Text style={[styles.arrowSmall, { color: statusConfig.statusColor }]}>›</Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  cardContainer: {
    marginBottom: spacing[5],
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    borderRadius: 20,
    borderWidth: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 5,
  },
  cardInner: {
    padding: spacing[4],
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing[4],
  },
  countdownContainer: {
    flex: 1,
  },
  countdownText: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.semibold,
  },
  arrow: {
    fontSize: 28,
    color: colors.secondary,
    fontWeight: 'bold',
  },
  matchContainer: {
    marginBottom: spacing[4],
    paddingVertical: spacing[2],
  },
  matchText: {
    fontSize: typography.fontSize.xl,
    fontWeight: typography.fontWeight.bold,
    color: colors.text,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    borderRadius: 25,
    borderWidth: 2,
    marginBottom: spacing[2],
  },
  statusText: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.bold,
  },
  arrowSmall: {
    fontSize: 20,
    fontWeight: 'bold',
  },
});