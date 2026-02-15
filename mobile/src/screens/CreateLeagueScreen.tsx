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
import { sportsService } from '../services/sports.service';
import type { Sport, Competition, Season } from '../types/sport.types';

const CreateLeagueScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<any>>();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<'PRIVATE' | 'PUBLIC'>('PRIVATE');
  const [maxMembers, setMaxMembers] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Competitions selection state
  const [sports, setSports] = useState<Sport[]>([]);
  const [selectedSportId, setSelectedSportId] = useState<string | null>(null);
  const [competitions, setCompetitions] = useState<Competition[]>([]);
  const [expandedCompetitionId, setExpandedCompetitionId] = useState<string | null>(null);
  const [seasons, setSeasons] = useState<Record<string, Season[]>>({});
  const [selectedSeasonIds, setSelectedSeasonIds] = useState<Set<string>>(new Set());
  const [loadingSports, setLoadingSports] = useState(true);
  const [loadingCompetitions, setLoadingCompetitions] = useState(false);
  const [loadingSeasons, setLoadingSeasons] = useState<string | null>(null);

  useEffect(() => {
    loadSports();
  }, []);

  const loadSports = async () => {
    try {
      const data = await sportsService.getSports();
      setSports(data);
    } catch {
      // Silently fail - sports section won't show
    } finally {
      setLoadingSports(false);
    }
  };

  const handleSelectSport = async (sportId: string) => {
    if (selectedSportId === sportId) {
      setSelectedSportId(null);
      setCompetitions([]);
      return;
    }
    setSelectedSportId(sportId);
    setExpandedCompetitionId(null);
    setCompetitions([]);
    setLoadingCompetitions(true);
    try {
      const data = await sportsService.getCompetitions(sportId);
      const active = data.filter((c) => c.isActive);
      setCompetitions(active);
      if (active.length === 0) {
        Alert.alert('Info', 'Aucune compétition active pour ce sport');
      }
    } catch (err: any) {
      setCompetitions([]);
      Alert.alert('Erreur', err?.message ?? 'Impossible de charger les compétitions');
    } finally {
      setLoadingCompetitions(false);
    }
  };

  const handleExpandCompetition = async (competitionId: string) => {
    if (expandedCompetitionId === competitionId) {
      setExpandedCompetitionId(null);
      return;
    }
    setExpandedCompetitionId(competitionId);
    if (!seasons[competitionId]) {
      setLoadingSeasons(competitionId);
      try {
        const data = await sportsService.getSeasons(competitionId);
        setSeasons((prev) => ({ ...prev, [competitionId]: data.filter((s) => s.isActive) }));
      } catch (err: any) {
        setSeasons((prev) => ({ ...prev, [competitionId]: [] }));
        Alert.alert('Erreur', err?.message ?? 'Impossible de charger les saisons');
      } finally {
        setLoadingSeasons(null);
      }
    }
  };

  const toggleSeason = (seasonId: string) => {
    setSelectedSeasonIds((prev) => {
      const next = new Set(prev);
      if (next.has(seasonId)) {
        next.delete(seasonId);
      } else {
        next.add(seasonId);
      }
      return next;
    });
  };

  const getSportIcon = (sport: Sport) => {
    if (sport.icon) return sport.icon;
    const icons: Record<string, string> = {
      football: '⚽', basketball: '🏀', tennis: '🎾',
      rugby: '🏉', combat: '🥊', mma: '🥊',
    };
    return icons[sport.slug] || '🏅';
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
        seasonIds: selectedSeasonIds.size > 0 ? Array.from(selectedSeasonIds) : undefined,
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
              <Pressable
                style={[styles.typeButton, type === 'PRIVATE' && styles.typeButtonActive]}
                onPress={() => setType('PRIVATE')}
              >
                <Text style={[styles.typeButtonText, type === 'PRIVATE' && styles.typeButtonTextActive]}>
                  Privée
                </Text>
              </Pressable>
              <Pressable
                style={[styles.typeButton, type === 'PUBLIC' && styles.typeButtonActive]}
                onPress={() => setType('PUBLIC')}
              >
                <Text style={[styles.typeButtonText, type === 'PUBLIC' && styles.typeButtonTextActive]}>
                  Publique
                </Text>
              </Pressable>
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

          {/* Competitions Selection */}
          <View style={styles.field}>
            <Text style={styles.label}>Compétitions suivies</Text>
            <Text style={styles.sublabel}>
              Sélectionnez les saisons à suivre dans cette league
            </Text>

            {loadingSports ? (
              <ActivityIndicator color="#22D3EE" style={{ marginTop: 12 }} />
            ) : (
              <>
                {/* Sport chips */}
                <View style={styles.chipsRow}>
                  {sports.map((sport) => (
                    <Pressable
                      key={sport.id}
                      style={[styles.chip, selectedSportId === sport.id && styles.chipActive]}
                      onPress={() => handleSelectSport(sport.id)}
                    >
                      <Text style={styles.chipIcon}>{getSportIcon(sport)}</Text>
                      <Text style={[styles.chipText, selectedSportId === sport.id && styles.chipTextActive]}>
                        {sport.name}
                      </Text>
                    </Pressable>
                  ))}
                </View>

                {/* Competitions list */}
                {loadingCompetitions ? (
                  <ActivityIndicator color="#22D3EE" style={{ marginTop: 12 }} />
                ) : selectedSportId && competitions.length === 0 ? (
                  <Text style={styles.noSeasons}>Aucune compétition pour ce sport</Text>
                ) : (
                  competitions.map((comp) => (
                    <View key={comp.id} style={styles.competitionItem}>
                      <Pressable
                        style={styles.competitionHeader}
                        onPress={() => handleExpandCompetition(comp.id)}
                      >
                        <Text style={styles.competitionName}>{comp.name}</Text>
                        <Text style={styles.expandIcon}>
                          {expandedCompetitionId === comp.id ? '▾' : '▸'}
                        </Text>
                      </Pressable>

                      {expandedCompetitionId === comp.id && (
                        <View style={styles.seasonsContainer}>
                          {loadingSeasons === comp.id ? (
                            <ActivityIndicator color="#22D3EE" size="small" />
                          ) : (seasons[comp.id] || []).length === 0 ? (
                            <Text style={styles.noSeasons}>Aucune saison active</Text>
                          ) : (
                            (seasons[comp.id] || []).map((season) => (
                              <Pressable
                                key={season.id}
                                style={[
                                  styles.seasonItem,
                                  selectedSeasonIds.has(season.id) && styles.seasonItemActive,
                                ]}
                                onPress={() => toggleSeason(season.id)}
                              >
                                <View style={[
                                  styles.checkbox,
                                  selectedSeasonIds.has(season.id) && styles.checkboxActive,
                                ]}>
                                  {selectedSeasonIds.has(season.id) && (
                                    <Text style={styles.checkmark}>✓</Text>
                                  )}
                                </View>
                                <Text style={styles.seasonName}>{season.name}</Text>
                              </Pressable>
                            ))
                          )}
                        </View>
                      )}
                    </View>
                  ))
                )}

                {/* Selected count */}
                {selectedSeasonIds.size > 0 && (
                  <View style={styles.selectedCount}>
                    <Text style={styles.selectedCountText}>
                      {selectedSeasonIds.size} saison{selectedSeasonIds.size > 1 ? 's' : ''} sélectionnée{selectedSeasonIds.size > 1 ? 's' : ''}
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
    backgroundColor: '#1E293B',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  textArea: { minHeight: 100, textAlignVertical: 'top' },
  typeRow: { flexDirection: 'row', gap: 12 },
  typeButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  typeButtonActive: { backgroundColor: 'rgba(34,211,238,0.2)', borderColor: '#22D3EE' },
  typeButtonText: { fontSize: 16, fontWeight: '700', color: 'rgba(255,255,255,0.5)' },
  typeButtonTextActive: { color: '#22D3EE' },

  // Sport chips
  chipsRow: { marginTop: 8, flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    gap: 6,
  },
  chipActive: { backgroundColor: 'rgba(34,211,238,0.2)', borderColor: '#22D3EE' },
  chipIcon: { fontSize: 16 },
  chipText: { fontSize: 14, fontWeight: '600', color: 'rgba(255,255,255,0.5)' },
  chipTextActive: { color: '#22D3EE' },

  // Competitions
  competitionItem: {
    backgroundColor: '#1E293B',
    borderRadius: 12,
    marginTop: 8,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  competitionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 14,
  },
  competitionName: { fontSize: 15, fontWeight: '700', color: '#FFFFFF', flex: 1 },
  expandIcon: { fontSize: 14, color: 'rgba(255,255,255,0.5)' },

  // Seasons
  seasonsContainer: { paddingHorizontal: 14, paddingBottom: 12, gap: 6 },
  seasonItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.05)',
    gap: 10,
  },
  seasonItemActive: { backgroundColor: 'rgba(34,211,238,0.1)' },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxActive: { borderColor: '#22D3EE', backgroundColor: '#22D3EE' },
  checkmark: { fontSize: 13, fontWeight: '900', color: '#FFFFFF' },
  seasonName: { fontSize: 14, color: '#FFFFFF', flex: 1 },
  noSeasons: { fontSize: 13, color: 'rgba(255,255,255,0.4)', fontStyle: 'italic' },

  // Selected count
  selectedCount: {
    marginTop: 4,
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: 'rgba(34,211,238,0.15)',
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  selectedCountText: { fontSize: 13, fontWeight: '700', color: '#22D3EE' },

  submitButton: {
    backgroundColor: '#22D3EE',
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
    marginTop: 12,
  },
  submitButtonDisabled: { opacity: 0.5 },
  submitText: { fontSize: 16, fontWeight: '900', color: '#FFFFFF' },
});

export default CreateLeagueScreen;
