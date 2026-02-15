import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';

interface Props {
  homeTeam: string;
  awayTeam: string;
  onSubmit: (prediction: Record<string, any>) => void;
  initialValues?: Record<string, any>;
}

interface SetScore {
  home: number;
  away: number;
}

const TennisPredictionForm: React.FC<Props> = ({
  homeTeam,
  awayTeam,
  onSubmit,
  initialValues,
}) => {
  const [winner, setWinner] = useState<'home' | 'away' | null>(
    initialValues?.winner ?? null
  );
  const [sets, setSets] = useState<SetScore[]>(
    initialValues?.sets ?? [{ home: 0, away: 0 }]
  );

  const adjustSetScore = (
    setIndex: number,
    player: 'home' | 'away',
    delta: number
  ) => {
    const newSets = [...sets];
    const currentScore = newSets[setIndex][player];
    newSets[setIndex][player] = Math.max(0, Math.min(7, currentScore + delta));
    setSets(newSets);
  };

  const addSet = () => {
    if (sets.length < 5) {
      setSets([...sets, { home: 0, away: 0 }]);
    }
  };

  const removeSet = () => {
    if (sets.length > 1) {
      setSets(sets.slice(0, -1));
    }
  };

  const handleSubmit = () => {
    if (!winner) {
      return;
    }
    onSubmit({
      winner,
      sets,
    });
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>Make Your Prediction</Text>

        {/* Winner Picker */}
        <Text style={styles.sectionLabel}>Winner</Text>
        <View style={styles.winnerContainer}>
          <TouchableOpacity
            style={[
              styles.winnerButton,
              winner === 'home' && styles.winnerButtonActive,
            ]}
            onPress={() => setWinner('home')}
          >
            <Text
              style={[
                styles.winnerButtonText,
                winner === 'home' && styles.winnerButtonTextActive,
              ]}
            >
              {homeTeam}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.winnerButton,
              winner === 'away' && styles.winnerButtonActive,
            ]}
            onPress={() => setWinner('away')}
          >
            <Text
              style={[
                styles.winnerButtonText,
                winner === 'away' && styles.winnerButtonTextActive,
              ]}
            >
              {awayTeam}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Sets Management */}
        <View style={styles.setsHeader}>
          <Text style={styles.sectionLabel}>Sets ({sets.length})</Text>
          <View style={styles.setButtons}>
            <TouchableOpacity
              style={[styles.setButton, sets.length >= 5 && styles.setButtonDisabled]}
              onPress={addSet}
              disabled={sets.length >= 5}
            >
              <Text style={styles.setButtonText}>+ Add Set</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.setButton, sets.length <= 1 && styles.setButtonDisabled]}
              onPress={removeSet}
              disabled={sets.length <= 1}
            >
              <Text style={styles.setButtonText}>- Remove</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Sets Score Inputs */}
        {sets.map((set, index) => (
          <View key={index} style={styles.setSection}>
            <Text style={styles.setNumber}>Set {index + 1}</Text>

            {/* Home Player Set Score */}
            <View style={styles.setScoreRow}>
              <Text style={styles.playerLabel}>{homeTeam}</Text>
              <View style={styles.scoreContainer}>
                <TouchableOpacity
                  style={styles.scoreButton}
                  onPress={() => adjustSetScore(index, 'home', -1)}
                >
                  <Text style={styles.scoreButtonText}>-</Text>
                </TouchableOpacity>
                <View style={styles.scoreDisplaySmall}>
                  <Text style={styles.scoreTextSmall}>{set.home}</Text>
                </View>
                <TouchableOpacity
                  style={styles.scoreButton}
                  onPress={() => adjustSetScore(index, 'home', 1)}
                >
                  <Text style={styles.scoreButtonText}>+</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Away Player Set Score */}
            <View style={styles.setScoreRow}>
              <Text style={styles.playerLabel}>{awayTeam}</Text>
              <View style={styles.scoreContainer}>
                <TouchableOpacity
                  style={styles.scoreButton}
                  onPress={() => adjustSetScore(index, 'away', -1)}
                >
                  <Text style={styles.scoreButtonText}>-</Text>
                </TouchableOpacity>
                <View style={styles.scoreDisplaySmall}>
                  <Text style={styles.scoreTextSmall}>{set.away}</Text>
                </View>
                <TouchableOpacity
                  style={styles.scoreButton}
                  onPress={() => adjustSetScore(index, 'away', 1)}
                >
                  <Text style={styles.scoreButtonText}>+</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        ))}

        {/* Submit Button */}
        <TouchableOpacity
          style={[styles.submitButton, !winner && styles.submitButtonDisabled]}
          onPress={handleSubmit}
          disabled={!winner}
        >
          <Text style={styles.submitButtonText}>Submit Prediction</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  card: {
    backgroundColor: 'rgba(30, 41, 59, 0.9)',
    borderRadius: 12,
    padding: 20,
    margin: 16,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 24,
    textAlign: 'center',
  },
  sectionLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 12,
  },
  winnerContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  winnerButton: {
    flex: 1,
    paddingVertical: 16,
    backgroundColor: '#1E293B',
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#1E293B',
    alignItems: 'center',
  },
  winnerButtonActive: {
    borderColor: '#22D3EE',
    backgroundColor: 'rgba(34, 211, 238, 0.2)',
  },
  winnerButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#94A3B8',
  },
  winnerButtonTextActive: {
    color: '#22D3EE',
  },
  setsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  setButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  setButton: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    backgroundColor: '#1E293B',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#22D3EE',
  },
  setButtonDisabled: {
    opacity: 0.5,
  },
  setButtonText: {
    fontSize: 12,
    color: '#22D3EE',
    fontWeight: '600',
  },
  setSection: {
    backgroundColor: '#1E293B',
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#334155',
  },
  setNumber: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#22D3EE',
    marginBottom: 12,
    textAlign: 'center',
  },
  setScoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  playerLabel: {
    fontSize: 14,
    color: '#FFFFFF',
    flex: 1,
  },
  scoreContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  scoreButton: {
    width: 36,
    height: 36,
    backgroundColor: '#0F172A',
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#22D3EE',
  },
  scoreButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#22D3EE',
  },
  scoreDisplaySmall: {
    width: 50,
    height: 40,
    backgroundColor: '#0F172A',
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#22D3EE',
  },
  scoreTextSmall: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  submitButton: {
    backgroundColor: '#22D3EE',
    borderRadius: 8,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 16,
  },
  submitButtonDisabled: {
    opacity: 0.5,
  },
  submitButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#0F172A',
  },
});

export default TennisPredictionForm;
