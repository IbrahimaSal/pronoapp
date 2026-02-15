import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { leaguesService } from '../services/leagues.service';

const JoinLeagueScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<any>>();
  const [code, setCode] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleJoin = async () => {
    if (!code.trim()) {
      Alert.alert('Erreur', 'Veuillez saisir un code d\'invitation');
      return;
    }

    setSubmitting(true);
    try {
      const league = await leaguesService.joinLeague(code.trim());
      Alert.alert('Bienvenue !', `Vous avez rejoint "${league.name}"`, [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (error: any) {
      Alert.alert('Erreur', error?.message ?? 'Code invalide');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Text style={styles.backText}>{'←'}</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Rejoindre</Text>
        </View>

        <View style={styles.content}>
          <Text style={styles.description}>
            Entrez le code d'invitation pour rejoindre une league
          </Text>

          <TextInput
            style={styles.codeInput}
            value={code}
            onChangeText={(text) => setCode(text.toUpperCase())}
            placeholder="A1B2C3D4"
            placeholderTextColor="rgba(255,255,255,0.3)"
            maxLength={8}
            autoCapitalize="characters"
            autoCorrect={false}
            textAlign="center"
          />

          <TouchableOpacity
            style={[styles.submitButton, submitting && styles.submitButtonDisabled]}
            onPress={handleJoin}
            disabled={submitting}
          >
            {submitting ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.submitText}>Rejoindre la league</Text>
            )}
          </TouchableOpacity>
        </View>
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
  content: { padding: 24, alignItems: 'center', gap: 24 },
  description: { fontSize: 16, color: 'rgba(255,255,255,0.6)', textAlign: 'center' },
  codeInput: {
    width: '100%',
    backgroundColor: '#1E293B',
    borderRadius: 16,
    padding: 20,
    fontSize: 32,
    fontWeight: '900',
    color: '#22D3EE',
    borderWidth: 2,
    borderColor: 'rgba(34,211,238,0.3)',
    letterSpacing: 8,
  },
  submitButton: {
    width: '100%',
    backgroundColor: '#22D3EE',
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
  },
  submitButtonDisabled: { opacity: 0.5 },
  submitText: { fontSize: 16, fontWeight: '900', color: '#FFFFFF' },
});

export default JoinLeagueScreen;
