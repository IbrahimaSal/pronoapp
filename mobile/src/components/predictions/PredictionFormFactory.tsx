import React from 'react';
import { Text, StyleSheet } from 'react-native';
import FootballPredictionForm from './FootballPredictionForm';
import type { CompetitionPlayer } from '../../services/events.service';

export interface ScoringRule {
  key: string;
  defaultPoints: number;
  isEnabled: boolean;
  category: string;
}

interface Props {
  sportSlug: string;
  homeTeam: string;
  awayTeam: string;
  startsAt: string;
  baseRules: ScoringRule[];
  buteursEnabled: boolean;
  onSubmit: (prediction: Record<string, any>) => void;
  initialValues?: Record<string, any>;
  submitting?: boolean;
  players?: CompetitionPlayer[];
}

const PredictionFormFactory: React.FC<Props> = ({ sportSlug, ...props }) => {
  if (sportSlug === 'football') {
    return <FootballPredictionForm {...props} />;
  }
  return <Text style={styles.unsupported}>Sport non supporté</Text>;
};

const styles = StyleSheet.create({
  unsupported: { color: '#FFFFFF', fontSize: 16, textAlign: 'center', marginTop: 20 },
});

export default PredictionFormFactory;
