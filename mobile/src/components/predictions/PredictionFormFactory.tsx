import React from 'react';
import { Text, StyleSheet } from 'react-native';
import FootballPredictionForm from './FootballPredictionForm';
import BasketballPredictionForm from './BasketballPredictionForm';
import TennisPredictionForm from './TennisPredictionForm';
import CombatPredictionForm from './CombatPredictionForm';
import RugbyPredictionForm from './RugbyPredictionForm';

interface Props {
  sportSlug: string;
  homeTeam: string;
  awayTeam: string;
  onSubmit: (prediction: Record<string, any>) => void;
  initialValues?: Record<string, any>;
}

const PredictionFormFactory: React.FC<Props> = ({ sportSlug, ...props }) => {
  switch (sportSlug) {
    case 'football':
      return <FootballPredictionForm {...props} />;
    case 'basketball':
      return <BasketballPredictionForm {...props} />;
    case 'tennis':
      return <TennisPredictionForm {...props} />;
    case 'ufc':
    case 'boxing':
    case 'wrestling':
      return <CombatPredictionForm {...props} />;
    case 'rugby':
      return <RugbyPredictionForm {...props} />;
    default:
      return <Text style={styles.unsupportedText}>Sport not supported</Text>;
  }
};

const styles = StyleSheet.create({
  unsupportedText: {
    color: '#FFFFFF',
    fontSize: 16,
    textAlign: 'center',
    marginTop: 20,
  },
});

export default PredictionFormFactory;
