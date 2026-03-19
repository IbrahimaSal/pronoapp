import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TextInput,
  Pressable,
  Alert,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { leaguesService } from '../services/leagues.service';
import type { AvailableCompetition } from '../types/league.types';

const sportIcons: Record<string, string> = {
  football: '⚽', basketball: '🏀', tennis: '🎾', rugby: '🏉',
};

const CreateLeagueScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<any>>();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<'PRIVATE' | 'PUBLIC'>('PRIVATE');
  const [maxMembers, setMaxMembers] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [competitions, setCompetitions] = useState<AvailableCompetition[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [loadingComps, setLoadingComps] = useState(true);
  const [selectedSport, setSelectedSport] = useState<string | null>(null);

  useEffect(() => {
    leaguesService.getAvailableCompetitions()
      .then((data) => {
        setCompetitions(data);
        if (data.length > 0) setSelectedSport(data[0].sportSlug);
      })
      .catch(() => {})
      .finally(() => setLoadingComps(false));
  }, []);

  const sports = [...new Set(competitions.map((c) => c.sportSlug))];
  const filtered = competitions.filter((c) => c.sportSlug === selectedSport);

  const toggleComp = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const handleCreate = async () => {
    if (!name.trim()) {
      Alert.alert('Erreur', 'Le nom est requis');
      return;
    }
    setSubmitting(true);
    try {
      const league = await leaguesService.createLeague({
        name: name.trim(),
        description: description.trim() || undefined,
        type,
        maxMembers: maxMembers ? parseInt(maxMembers, 10) : undefined,
        competitionIds: selectedIds.size > 0 ? Array.from(selectedIds) : undefined,
      });
      Alert.alert('League créée !', `Code d'invitation: ${league.inviteCode}`, [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (error: any) {
      Alert.alert('Erreur', error?.message ?? 'Impossible de créer la league');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <Pressable onPress={() => navigation.goBack()} style={styles.backButton}>
            <Text style={styles.backText}>{'←'}</Text>
          </Pressable>
          <Text style={styles.headerTitle}>Créer une league</Text>
        </View>

        <ScrollView contentContainerStyle={styles.form}>
          <View style={styles.field}>
            <Text style={styles.label}>Nom *</Text>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="Ex: Les Experts"
              placeholderTextColor="rgba(255,255,255,0.3)"
              maxLength={100}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Description</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={description}
              onChangeText={setDescription}
              placeholder="Décrivez votre league..."
              placeholderTextColor="rgba(255,255,255,0.3)"
              multiline
              maxLength={500}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Type</Text>
            <View style={styles.typeRow}>
              {(['PRIVATE', 'PUBLIC'] as const).map((t) => (
                <Pressable
                  key={t}
                  style={[styles.typeButton, type === t && styles.typeButtonActive]}
                  onPress={() => setType(t)}
                >
                  <Text style={[styles.typeButtonText, type === t && styles.typeButtonTextActive]}>
                    {t === 'PRIVATE' ? 'Privée' : 'Publique'}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Membres max (optionnel)</Text>
            <TextInput
              style={styles.input}
              value={maxMembers}
              onChangeText={setMaxMembers}
              placeholder="Illimité"
              placeholderTextColor="rgba(255,255,255,0.3)"
              keyboardType="number-pad"
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Compétitions suivies</Text>
            <Text style={styles.sublabel}>Sélectionnez les compétitions à suivre</Text>

            {loadingComps ? (
              <ActivityIndicator color="#22D3EE" style={{ marginTop: 12 }} />
            ) : (
              <>
                <View style={styles.sportTabs}>
                  {sports.map((sport) => (
                    <Pressable
                      key={sport}
                      style={[styles.sportTab, selectedSport === sport && styles.sportTabActive]}
                      onPress={() => setSelectedSport(sport)}
                    >
                      <Text style={styles.sportTabIcon}>{sportIcons[sport] ?? '🏅'}</Text>
                      <Text style={[styles.sportTabText, selectedSport === sport && styles.sportTabTextActive]}>
                        {sport.charAt(0).toUpperCase() + sport.slice(1)}
                      </Text>
                    </Pressable>
                  ))}
                </View>

                {filtered.map((comp) => {
                  const selected = selectedIds.has(comp.id);
                  return (
                    <Pressable
                      key={comp.id}
                      style={[styles.compItem, selected && styles.compItemSelected]}
                      onPress={() => toggleComp(comp.id)}
                    >
                      <View style={[styles.checkbox, selected && styles.checkboxActive]}>
                        {selected && <Text style={styles.checkmark}>✓</Text>}
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.compName}>{comp.name}</Text>
                        {comp.country && <Text style={styles.compCountry}>{comp.country}</Text>}
                      </View>
                    </Pressable>
                  );
                })}

                {selectedIds.size > 0 && (
                  <View style={styles.selectedCount}>
                    <Text style={styles.selectedCountText}>
                      {selectedIds.size} compétition{selectedIds.size > 1 ? 's' : ''} sélectionnée{selectedIds.size > 1 ? 's' : ''}
                    </Text>
                  </View>
                )}
              </>
            )}
          </View>

          <Pressable
            style={[styles.submitButton, submitting && styles.submitButtonDisabled]}
            onPress={handleCreate}
            disabled={submitting}
          >
            {submitting ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.submitText}>Créer la league</Text>
            )}
          </Pressable>
        </ScrollView>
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
  form: { padding: 16, gap: 20, paddingBottom: 40 },
  field: { gap: 8 },
  label: { fontSize: 14, fontWeight: '700', color: 'rgba(255,255,255,0.8)' },
  sublabel: { fontSize: 12, color: 'rgba(255,255,255,0.4)' },
  input: {
    backgroundColor: '#1E293B', borderRadius: 12, padding: 16,
    fontSize: 16, color: '#FFFFFF', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
  },
  textArea: { minHeight: 100, textAlignVertical: 'top' },
  typeRow: { flexDirection: 'row', gap: 12 },
  typeButton: {
    flex: 1, paddingVertical: 14, borderRadius: 12, alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.1)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
  },
  typeButtonActive: { backgroundColor: 'rgba(34,211,238,0.2)', borderColor: '#22D3EE' },
  typeButtonText: { fontSize: 16, fontWeight: '700', color: 'rgba(255,255,255,0.5)' },
  typeButtonTextActive: { color: '#22D3EE' },
  sportTabs: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 },
  sportTab: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
  },
  sportTabActive: { backgroundColor: 'rgba(34,211,238,0.2)', borderColor: '#22D3EE' },
  sportTabIcon: { fontSize: 15 },
  sportTabText: { fontSize: 13, fontWeight: '600', color: 'rgba(255,255,255,0.5)' },
  sportTabTextActive: { color: '#22D3EE' },
  compItem: {
    flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12,
    borderRadius: 10, marginBottom: 4, backgroundColor: 'rgba(255,255,255,0.04)',
  },
  compItemSelected: { backgroundColor: 'rgba(34,211,238,0.1)', borderWidth: 1, borderColor: 'rgba(34,211,238,0.3)' },
  compName: { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },
  compCountry: { fontSize: 11, color: 'rgba(255,255,255,0.4)', marginTop: 1 },
  checkbox: {
    width: 22, height: 22, borderRadius: 6, borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.3)', justifyContent: 'center', alignItems: 'center',
  },
  checkboxActive: { borderColor: '#22D3EE', backgroundColor: '#22D3EE' },
  checkmark: { fontSize: 13, fontWeight: '900', color: '#FFFFFF' },
  selectedCount: {
    marginTop: 4, paddingVertical: 8, paddingHorizontal: 12,
    backgroundColor: 'rgba(34,211,238,0.15)', borderRadius: 8, alignSelf: 'flex-start',
  },
  selectedCountText: { fontSize: 13, fontWeight: '700', color: '#22D3EE' },
  submitButton: {
    backgroundColor: '#22D3EE', paddingVertical: 16, borderRadius: 16,
    alignItems: 'center', marginTop: 12,
  },
  submitButtonDisabled: { opacity: 0.5 },
  submitText: { fontSize: 16, fontWeight: '900', color: '#FFFFFF' },
});

export default CreateLeagueScreen;
