import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';

interface Props {
  homeTeam: string;
  awayTeam: string;
  onSubmit: (prediction: Record<string, any>) => void;
  initialValues?: Record<string, any>;
}

type Method = 'KO_TKO' | 'SUBMISSION' | 'DECISION' | 'DQ';

const CombatPredictionForm: React.FC<Props> = ({
  homeTeam,
  awayTeam,
  onSubmit,
  initialValues,
}) => {
  const [winner, setWinner] = useState<'home' | 'away' | null>(
    initialValues?.winner ?? null
  );
  const [method, setMethod] = useState<Method | null>(
    initialValues?.method ?? null
  );
  const [round, setRound] = useState<number | null>(
    initialValues?.round ?? null
  );

  const methods: { value: Method; label: string }[] = [
    { value: 'KO_TKO', label: 'KO/TKO' },
    { value: 'SUBMISSION', label: 'Submission' },
    { value: 'DECISION', label: 'Decision' },
    { value: 'DQ', label: 'DQ' },
  ];

  const rounds = Array.from({ length: 12 }, (_, i) => i + 1);

  const handleSubmit = () => {
    if (!winner) {
      return;
    }
    const prediction: Record<string, any> = { winner };
    if (method) prediction.method = method;
    if (round) prediction.round = round;
    onSubmit(prediction);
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

        {/* Method Picker (Optional) */}
        <Text style={styles.sectionLabel}>Method (Optional)</Text>
        <View style={styles.methodContainer}>
          {methods.map((m) => (
            <TouchableOpacity
              key={m.value}
              style={[
                styles.methodButton,
                method === m.value && styles.methodButtonActive,
              ]}
              onPress={() => setMethod(method === m.value ? null : m.value)}
            >
              <Text
                style={[
                  styles.methodButtonText,
                  method === m.value && styles.methodButtonTextActive,
                ]}
              >
                {m.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Round Picker (Optional) */}
        <Text style={styles.sectionLabel}>Round (Optional)</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.roundScrollView}
        >
          <View style={styles.roundContainer}>
            {rounds.map((r) => (
              <TouchableOpacity
                key={r}
                style={[
                  styles.roundButton,
                  round === r && styles.roundButtonActive,
                ]}
                onPress={() => setRound(round === r ? null : r)}
              >
                <Text
                  style={[
                    styles.roundButtonText,
                    round === r && styles.roundButtonTextActive,
                  ]}
                >
                  {r}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>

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
    marginTop: 8,
  },
  winnerContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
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
  methodContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 16,
  },
  methodButton: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#1E293B',
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#1E293B',
    minWidth: '47%',
    alignItems: 'center',
  },
  methodButtonActive: {
    borderColor: '#22D3EE',
    backgroundColor: 'rgba(34, 211, 238, 0.2)',
  },
  methodButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#94A3B8',
  },
  methodButtonTextActive: {
    color: '#22D3EE',
  },
  roundScrollView: {
    marginBottom: 16,
  },
  roundContainer: {
    flexDirection: 'row',
    gap: 10,
    paddingBottom: 4,
  },
  roundButton: {
    width: 50,
    height: 50,
    backgroundColor: '#1E293B',
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#1E293B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  roundButtonActive: {
    borderColor: '#22D3EE',
    backgroundColor: 'rgba(34, 211, 238, 0.2)',
  },
  roundButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#94A3B8',
  },
  roundButtonTextActive: {
    color: '#22D3EE',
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

export default CombatPredictionForm;
