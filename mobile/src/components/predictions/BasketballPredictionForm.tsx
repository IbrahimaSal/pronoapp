import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';

interface Props {
  homeTeam: string;
  awayTeam: string;
  onSubmit: (prediction: Record<string, any>) => void;
  initialValues?: Record<string, any>;
}

const BasketballPredictionForm: React.FC<Props> = ({
  homeTeam,
  awayTeam,
  onSubmit,
  initialValues,
}) => {
  const [homeScore, setHomeScore] = useState<number>(
    initialValues?.homeScore ?? 0
  );
  const [awayScore, setAwayScore] = useState<number>(
    initialValues?.awayScore ?? 0
  );

  const adjustScore = (
    current: number,
    delta: number,
    setter: (value: number) => void
  ) => {
    const newValue = Math.max(0, Math.min(99, current + delta));
    setter(newValue);
  };

  const handleSubmit = () => {
    onSubmit({
      homeScore,
      awayScore,
    });
  };

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>Make Your Prediction</Text>

        {/* Home Team Score */}
        <View style={styles.teamSection}>
          <Text style={styles.teamName}>{homeTeam}</Text>
          <View style={styles.scoreContainer}>
            <TouchableOpacity
              style={styles.scoreButton}
              onPress={() => adjustScore(homeScore, -1, setHomeScore)}
            >
              <Text style={styles.scoreButtonText}>-</Text>
            </TouchableOpacity>
            <View style={styles.scoreDisplay}>
              <Text style={styles.scoreText}>{homeScore}</Text>
            </View>
            <TouchableOpacity
              style={styles.scoreButton}
              onPress={() => adjustScore(homeScore, 1, setHomeScore)}
            >
              <Text style={styles.scoreButtonText}>+</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Away Team Score */}
        <View style={styles.teamSection}>
          <Text style={styles.teamName}>{awayTeam}</Text>
          <View style={styles.scoreContainer}>
            <TouchableOpacity
              style={styles.scoreButton}
              onPress={() => adjustScore(awayScore, -1, setAwayScore)}
            >
              <Text style={styles.scoreButtonText}>-</Text>
            </TouchableOpacity>
            <View style={styles.scoreDisplay}>
              <Text style={styles.scoreText}>{awayScore}</Text>
            </View>
            <TouchableOpacity
              style={styles.scoreButton}
              onPress={() => adjustScore(awayScore, 1, setAwayScore)}
            >
              <Text style={styles.scoreButtonText}>+</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Submit Button */}
        <TouchableOpacity style={styles.submitButton} onPress={handleSubmit}>
          <Text style={styles.submitButtonText}>Submit Prediction</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F172A',
    padding: 16,
  },
  card: {
    backgroundColor: 'rgba(30, 41, 59, 0.9)',
    borderRadius: 12,
    padding: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 24,
    textAlign: 'center',
  },
  teamSection: {
    marginBottom: 24,
  },
  teamName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 12,
    textAlign: 'center',
  },
  scoreContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scoreButton: {
    width: 50,
    height: 50,
    backgroundColor: '#1E293B',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#22D3EE',
  },
  scoreButtonText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#22D3EE',
  },
  scoreDisplay: {
    width: 80,
    height: 60,
    backgroundColor: '#1E293B',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 16,
    borderWidth: 2,
    borderColor: '#22D3EE',
  },
  scoreText: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  submitButton: {
    backgroundColor: '#22D3EE',
    borderRadius: 8,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  submitButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#0F172A',
  },
});

export default BasketballPredictionForm;
