import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { TouchableOpacity } from 'react-native';
import PredictionFormFactory from '../components/predictions/PredictionFormFactory';
import { predictionsService } from '../services/predictions.service';

const PredictionFormScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<any>>();
  const route = useRoute<any>();
  const { eventId, sportSlug, homeTeam, awayTeam } = route.params;
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (prediction: Record<string, any>) => {
    setSubmitting(true);
    try {
      await predictionsService.createPrediction(eventId, prediction as any);
      Alert.alert('Prono enregistré !', 'Votre pronostic a été enregistré avec succès.', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (error: any) {
      Alert.alert('Erreur', error?.message ?? 'Impossible de soumettre le pronostic');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Text style={styles.backText}>{'←'}</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Mon pronostic</Text>
        </View>

        {submitting ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#22D3EE" />
            <Text style={styles.loadingText}>Envoi en cours...</Text>
          </View>
        ) : (
          <PredictionFormFactory
            sportSlug={sportSlug}
            homeTeam={homeTeam}
            awayTeam={awayTeam}
            onSubmit={handleSubmit}
          />
        )}
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F172A' },
  safeArea: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 12 },
  backButton: { padding: 8 },
  backText: { fontSize: 24, color: '#FFFFFF' },
  headerTitle: { fontSize: 24, fontWeight: '900', color: '#FFFFFF' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 16 },
  loadingText: { fontSize: 16, color: 'rgba(255,255,255,0.6)' },
});

export default PredictionFormScreen;
