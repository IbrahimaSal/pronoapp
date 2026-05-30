import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { leaguesService } from '../services/leagues.service';
import { tokenStorage } from '../utils/tokenStorage';
import type { League, LeagueMember, AvailableCompetition } from '../types/league.types';

const sportIcons: Record<string, string> = {
  football: '⚽', basketball: '🏀', tennis: '🎾',
};

const LeagueDetailScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<any>>();
  const route = useRoute<any>();
  const { leagueId } = route.params;

  const [league, setLeague] = useState<League | null>(null);
  const [members, setMembers] = useState<LeagueMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  const [editModalVisible, setEditModalVisible] = useState(false);
  const [availableComps, setAvailableComps] = useState<AvailableCompetition[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [loadingComps, setLoadingComps] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      const [leagueData, membersData, user] = await Promise.all([
        leaguesService.getLeagueDetail(leagueId),
        leaguesService.getLeaderboard(leagueId),
        tokenStorage.getUser(),
      ]);
      setLeague(leagueData);
      setMembers(membersData);
      if (user) setCurrentUserId(user.id || user.sub);
    } catch (error) {
      console.error('Failed to load league:', error);
    } finally {
      setLoading(false);
    }
  };

  const openEditCompetitions = async () => {
    setEditModalVisible(true);
    setLoadingComps(true);
    try {
      const comps = await leaguesService.getAvailableCompetitions();
      setAvailableComps(comps);
      setSelectedIds(new Set((league?.competitions ?? []).map((c) => c.competitionId)));
    } catch {
      Alert.alert('Erreur', 'Impossible de charger les compétitions');
      setEditModalVisible(false);
    } finally {
      setLoadingComps(false);
    }
  };

  const toggleComp = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const saveCompetitions = async () => {
    setSaving(true);
    try {
      await leaguesService.updateCompetitions(leagueId, Array.from(selectedIds));
      setEditModalVisible(false);
      await loadData();
    } catch {
      Alert.alert('Erreur', 'Impossible de sauvegarder');
    } finally {
      setSaving(false);
    }
  };

  const handleLeaveLeague = () => {
    Alert.alert('Quitter la league', 'Êtes-vous sûr ?', [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Quitter', style: 'destructive',
        onPress: async () => {
          try { await leaguesService.leaveLeague(leagueId); navigation.goBack(); }
          catch { Alert.alert('Erreur', 'Impossible de quitter la league'); }
        },
      },
    ]);
  };

  const handleDeleteLeague = () => {
    Alert.alert('Supprimer la league', 'Cette action est irréversible.', [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Supprimer', style: 'destructive',
        onPress: async () => {
          try { await leaguesService.deleteLeague(leagueId); navigation.goBack(); }
          catch { Alert.alert('Erreur', 'Impossible de supprimer la league'); }
        },
      },
    ]);
  };

  const getRankColor = (rank: number | null) => {
    if (rank === 1) return '#FFD700';
    if (rank === 2) return '#C0C0C0';
    if (rank === 3) return '#CD7F32';
    return '#FFFFFF';
  };

  const isCreator = league && currentUserId && league.creatorId === currentUserId;
  const currentMember = members.find((m) => m.userId === currentUserId);
  const isAdmin = currentMember?.role === 'ADMIN';
  const linkedComps = league?.competitions ?? [];
  const sports = [...new Set(availableComps.map((c) => c.sportSlug))];
  const compsBySport = sports.reduce<Record<string, AvailableCompetition[]>>((acc, s) => {
    acc[s] = availableComps.filter((c) => c.sportSlug === s);
    return acc;
  }, {});

  if (loading || !league) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#22D3EE" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Text style={styles.backText}>{'←'}</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle} numberOfLines={1}>{league.name}</Text>
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.infoCard}>
            {league.description && <Text style={styles.description}>{league.description}</Text>}
            <View style={styles.infoRow}>
              <View style={styles.infoItem}>
                <Text style={styles.infoLabel}>Type</Text>
                <Text style={styles.infoValue}>{league.type}</Text>
              </View>
              <View style={styles.infoItem}>
                <Text style={styles.infoLabel}>Membres</Text>
                <Text style={styles.infoValue}>{members.length}{league.maxMembers ? `/${league.maxMembers}` : ''}</Text>
              </View>
              {league.inviteCode && (
                <View style={styles.infoItem}>
                  <Text style={styles.infoLabel}>Code</Text>
                  <Text style={styles.codeValue}>{league.inviteCode}</Text>
                </View>
              )}
            </View>
          </View>

          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Compétitions suivies</Text>
            {isCreator && (
              <TouchableOpacity style={styles.editButton} onPress={openEditCompetitions} activeOpacity={0.7}>
                <Text style={styles.editButtonText}>✏️ Modifier</Text>
              </TouchableOpacity>
            )}
          </View>

          {linkedComps.length === 0 ? (
            <View style={styles.emptyComps}>
              <Text style={styles.emptyCompsText}>Aucune compétition configurée</Text>
              {isCreator && (
                <TouchableOpacity style={styles.configureButton} onPress={openEditCompetitions} activeOpacity={0.7}>
                  <Text style={styles.configureButtonText}>+ Configurer</Text>
                </TouchableOpacity>
              )}
            </View>
          ) : (
            linkedComps.map((lc) => (
              <View key={lc.id} style={styles.competitionRow}>
                <Text style={styles.competitionIcon}>
                  {sportIcons[lc.competition.sport.slug] ?? '🏅'}
                </Text>
                <View style={styles.competitionInfo}>
                  <Text style={styles.competitionName}>{lc.competition.name}</Text>
                  {lc.competition.country && (
                    <Text style={styles.competitionCountry}>{lc.competition.country}</Text>
                  )}
                </View>
              </View>
            ))
          )}

          <Text style={styles.sectionTitle}>Classement</Text>
          {members.map((member, index) => (
            <View key={member.id} style={styles.memberRow}>
              <Text style={[styles.rank, { color: getRankColor(member.rank ?? index + 1) }]}>
                #{member.rank ?? index + 1}
              </Text>
              <View style={styles.memberAvatar}>
                <Text style={styles.memberInitial}>{member.user.username.charAt(0).toUpperCase()}</Text>
              </View>
              <View style={styles.memberInfo}>
                <Text style={styles.memberName}>{member.user.username}</Text>
                <Text style={styles.memberRole}>{member.role}</Text>
              </View>
              <Text style={styles.memberPoints}>{member.totalPoints} pts</Text>
            </View>
          ))}

          <View style={styles.actionsSection}>
            <TouchableOpacity
              style={styles.rulesButton}
              onPress={() => navigation.navigate('LeagueRules', {
                leagueId,
                leagueName: league.name,
                isAdmin: !!isAdmin,
                scoringPreset: league.settings?.scoringPreset,
              })}
              activeOpacity={0.7}
            >
              <Text style={styles.rulesButtonText}>📋 Règles de scoring</Text>
            </TouchableOpacity>
            {isCreator ? (
              <TouchableOpacity style={styles.deleteButton} onPress={handleDeleteLeague}>
                <Text style={styles.deleteButtonText}>Supprimer la league</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity style={styles.leaveButton} onPress={handleLeaveLeague}>
                <Text style={styles.leaveButtonText}>Quitter la league</Text>
              </TouchableOpacity>
            )}
          </View>
        </ScrollView>
      </SafeAreaView>

      <Modal visible={editModalVisible} animationType="slide" transparent onRequestClose={() => setEditModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Compétitions suivies</Text>
              <TouchableOpacity onPress={() => setEditModalVisible(false)}>
                <Text style={styles.modalClose}>✕</Text>
              </TouchableOpacity>
            </View>

            {loadingComps ? (
              <ActivityIndicator color="#22D3EE" style={{ marginVertical: 40 }} />
            ) : (
              <ScrollView style={styles.modalScroll} showsVerticalScrollIndicator={false}>
                {Object.entries(compsBySport).map(([sport, comps]) => (
                  <View key={sport}>
                    <Text style={styles.sportGroupLabel}>
                      {sportIcons[sport] ?? '🏅'} {sport.charAt(0).toUpperCase() + sport.slice(1)}
                    </Text>
                    {comps.map((c) => {
                      const selected = selectedIds.has(c.id);
                      return (
                        <Pressable key={c.id} style={[styles.compItem, selected && styles.compItemSelected]} onPress={() => toggleComp(c.id)}>
                          <View style={[styles.checkbox, selected && styles.checkboxActive]}>
                            {selected && <Text style={styles.checkmark}>✓</Text>}
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text style={styles.compItemName}>{c.name}</Text>
                            {c.country && <Text style={styles.compItemCountry}>{c.country}</Text>}
                          </View>
                        </Pressable>
                      );
                    })}
                  </View>
                ))}
              </ScrollView>
            )}

            <TouchableOpacity
              style={[styles.saveButton, saving && { opacity: 0.5 }]}
              onPress={saveCompetitions}
              disabled={saving}
              activeOpacity={0.8}
            >
              {saving
                ? <ActivityIndicator color="#FFFFFF" />
                : <Text style={styles.saveButtonText}>Enregistrer ({selectedIds.size} sélectionnée{selectedIds.size > 1 ? 's' : ''})</Text>
              }
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F172A' },
  safeArea: { flex: 1 },
  loadingContainer: { flex: 1, backgroundColor: '#0F172A', justifyContent: 'center', alignItems: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 12 },
  backButton: { padding: 8 },
  backText: { fontSize: 24, color: '#FFFFFF' },
  headerTitle: { fontSize: 24, fontWeight: '900', color: '#FFFFFF', flex: 1 },
  scrollContent: { padding: 16, gap: 16, paddingBottom: 40 },
  infoCard: { backgroundColor: 'rgba(30,41,59,0.9)', borderRadius: 16, padding: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', gap: 12 },
  description: { fontSize: 14, color: 'rgba(255,255,255,0.7)' },
  infoRow: { flexDirection: 'row', gap: 16 },
  infoItem: { flex: 1 },
  infoLabel: { fontSize: 10, fontWeight: '700', color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase' },
  infoValue: { fontSize: 16, fontWeight: '700', color: '#FFFFFF', marginTop: 4 },
  codeValue: { fontSize: 16, fontWeight: '900', color: '#22D3EE', marginTop: 4, letterSpacing: 2 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { fontSize: 20, fontWeight: '900', color: '#FFFFFF' },
  editButton: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, backgroundColor: 'rgba(34,211,238,0.15)', borderWidth: 1, borderColor: 'rgba(34,211,238,0.3)' },
  editButtonText: { fontSize: 12, fontWeight: '700', color: '#22D3EE' },
  emptyComps: { alignItems: 'center', padding: 24, gap: 12, backgroundColor: 'rgba(30,41,59,0.5)', borderRadius: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)' },
  emptyCompsText: { fontSize: 14, color: 'rgba(255,255,255,0.4)' },
  configureButton: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 8, backgroundColor: '#22D3EE' },
  configureButtonText: { fontSize: 13, fontWeight: '800', color: '#0F172A' },
  competitionRow: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: 'rgba(30,41,59,0.9)', borderRadius: 12, padding: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)' },
  competitionIcon: { fontSize: 24 },
  competitionInfo: { flex: 1 },
  competitionName: { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },
  competitionCountry: { fontSize: 11, color: 'rgba(255,255,255,0.4)', marginTop: 2 },
  memberRow: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: 'rgba(30,41,59,0.9)', borderRadius: 12, padding: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)' },
  rank: { fontSize: 16, fontWeight: '900', width: 36, textAlign: 'center' },
  memberAvatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(34,211,238,0.2)', justifyContent: 'center', alignItems: 'center' },
  memberInitial: { fontSize: 16, fontWeight: '900', color: '#22D3EE' },
  memberInfo: { flex: 1 },
  memberName: { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },
  memberRole: { fontSize: 10, color: 'rgba(255,255,255,0.4)' },
  memberPoints: { fontSize: 16, fontWeight: '900', color: '#22D3EE' },
  actionsSection: { marginTop: 8, gap: 10 },
  rulesButton: { borderWidth: 1, borderColor: 'rgba(34,211,238,0.4)', borderRadius: 12, paddingVertical: 12, alignItems: 'center', backgroundColor: 'rgba(34,211,238,0.05)' },
  rulesButtonText: { fontSize: 13, fontWeight: '700', color: '#22D3EE' },
  leaveButton: { backgroundColor: 'transparent', borderWidth: 1, borderColor: '#F97316', borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
  leaveButtonText: { fontSize: 14, fontWeight: '700', color: '#F97316' },
  deleteButton: { backgroundColor: 'rgba(239,68,68,0.15)', borderWidth: 1, borderColor: '#EF4444', borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
  deleteButtonText: { fontSize: 14, fontWeight: '700', color: '#EF4444' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  modalSheet: { backgroundColor: '#1E293B', borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingBottom: 32, maxHeight: '80%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.08)' },
  modalTitle: { fontSize: 18, fontWeight: '900', color: '#FFFFFF' },
  modalClose: { fontSize: 18, color: 'rgba(255,255,255,0.5)', padding: 4 },
  modalScroll: { paddingHorizontal: 16, paddingTop: 8 },
  sportGroupLabel: { fontSize: 13, fontWeight: '800', color: 'rgba(255,255,255,0.5)', textTransform: 'uppercase', marginTop: 16, marginBottom: 6 },
  compItem: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 10, marginBottom: 4, backgroundColor: 'rgba(255,255,255,0.04)' },
  compItemSelected: { backgroundColor: 'rgba(34,211,238,0.1)', borderWidth: 1, borderColor: 'rgba(34,211,238,0.3)' },
  compItemName: { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },
  compItemCountry: { fontSize: 11, color: 'rgba(255,255,255,0.4)', marginTop: 1 },
  checkbox: { width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: 'rgba(255,255,255,0.3)', justifyContent: 'center', alignItems: 'center' },
  checkboxActive: { borderColor: '#22D3EE', backgroundColor: '#22D3EE' },
  checkmark: { fontSize: 12, fontWeight: '900', color: '#FFFFFF' },
  saveButton: { marginHorizontal: 16, marginTop: 16, backgroundColor: '#22D3EE', borderRadius: 14, paddingVertical: 14, alignItems: 'center' },
  saveButtonText: { fontSize: 15, fontWeight: '900', color: '#0F172A' },
});

export default LeagueDetailScreen;
