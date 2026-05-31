import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { leaguesService } from '../services/leagues.service';
import { tokenStorage } from '../utils/tokenStorage';
import type { League, LeagueMember, AvailableCompetition } from '../types/league.types';
import { colors } from '../theme/colors';
import { spacing, radius } from '../theme/spacing';

const SPORT_ICONS: Record<string, string> = {
  football: '⚽', basketball: '🏀', tennis: '🎾',
};

const SAFE_EDGES = ['top'] as const;

const getRankColor = (rank: number | null): string => {
  if (rank === 1) return colors.gold;
  if (rank === 2) return colors.t2;
  if (rank === 3) return colors.orange;
  return colors.t1;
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

  const isCreator = league && currentUserId && league.creatorId === currentUserId;
  const currentMember = members.find((m) => m.userId === currentUserId);
  const isAdmin = currentMember?.role === 'ADMIN';
  const linkedComps = league?.competitions ?? [];
  const compsBySport = useMemo(() => {
    const sports = [...new Set(availableComps.map((c) => c.sportSlug))];
    return sports.reduce<Record<string, AvailableCompetition[]>>((acc, s) => {
      acc[s] = availableComps.filter((c) => c.sportSlug === s);
      return acc;
    }, {});
  }, [availableComps]);

  if (loading || !league) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.cyan} />
      </View>
    );
  }

  return (
    <>
      <SafeAreaView style={styles.safe} edges={SAFE_EDGES}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn} activeOpacity={0.7}>
            <Text style={styles.backArrow}>←</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle} numberOfLines={1}>{league.name}</Text>
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent}>
          {/* Badges info */}
          <View style={styles.infoCard}>
            <View style={styles.badgeRow}>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>🔒 {league.type}</Text>
              </View>
              <View style={[styles.badge, styles.badgeBlue]}>
                <Text style={[styles.badgeText, styles.badgeTextBlue]}>👥 {members.length} membres</Text>
              </View>
              {league.inviteCode && (
                <View style={styles.codeChip}>
                  <Text style={styles.codeChipText}>{league.inviteCode}</Text>
                </View>
              )}
            </View>
          </View>

          {/* Competitions */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionLabel}>COMPÉTITIONS</Text>
            {isCreator && (
              <TouchableOpacity style={styles.editBtn} onPress={openEditCompetitions} activeOpacity={0.7}>
                <Text style={styles.editBtnText}>+ Modifier</Text>
              </TouchableOpacity>
            )}
          </View>

          {linkedComps.length === 0 ? (
            <View style={styles.emptyComps}>
              <Text style={styles.emptyCompsText}>Aucune compétition configurée</Text>
              {isCreator && (
                <TouchableOpacity style={styles.configureBtn} onPress={openEditCompetitions} activeOpacity={0.7}>
                  <Text style={styles.configureBtnText}>+ Configurer</Text>
                </TouchableOpacity>
              )}
            </View>
          ) : (
            <View style={styles.compTags}>
              {linkedComps.map((lc) => (
                <View key={lc.id} style={styles.compTag}>
                  <Text style={styles.compTagText}>
                    {SPORT_ICONS[lc.competition.sport.slug] ?? '🏅'} {lc.competition.name}
                  </Text>
                </View>
              ))}
            </View>
          )}

          {/* Action buttons */}
          <TouchableOpacity
            style={styles.matchdayBtn}
            onPress={() => navigation.navigate('LeagueMatchday', { leagueId, leagueName: league.name })}
            activeOpacity={0.7}
          >
            <Text style={styles.matchdayBtnText}>📅 Voir les matchs</Text>
          </TouchableOpacity>

          {/* Leaderboard */}
          <Text style={styles.sectionLabel}>CLASSEMENT</Text>
          {members.map((member, index) => (
            <View key={member.id} style={styles.lbRow}>
              <Text style={[styles.lbRank, { color: getRankColor(member.rank ?? index + 1) }]}>
                {index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `#${member.rank ?? index + 1}`}
              </Text>
              <View style={styles.lbAvatar}>
                <Text style={styles.lbAvatarText}>{member.user.username.charAt(0).toUpperCase()}</Text>
              </View>
              <Text style={styles.lbName}>{member.user.username}</Text>
              <Text style={styles.lbPts}>{member.totalPoints}</Text>
            </View>
          ))}

          {/* Scoring rules */}
          <TouchableOpacity
            style={styles.rulesBtn}
            onPress={() => navigation.navigate('LeagueRules', {
              leagueId,
              leagueName: league.name,
              isAdmin: !!isAdmin,
              scoringPreset: league.settings?.scoringPreset,
            })}
            activeOpacity={0.7}
          >
            <Text style={styles.rulesBtnText}>📋 Règles de scoring</Text>
          </TouchableOpacity>

          {isCreator ? (
            <TouchableOpacity style={styles.deleteBtn} onPress={handleDeleteLeague} activeOpacity={0.7}>
              <Text style={styles.deleteBtnText}>Supprimer la league</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity style={styles.leaveBtn} onPress={handleLeaveLeague} activeOpacity={0.7}>
              <Text style={styles.leaveBtnText}>Quitter la ligue</Text>
            </TouchableOpacity>
          )}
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
              <ActivityIndicator color={colors.cyan} style={styles.modalLoader} />
            ) : (
              <ScrollView style={styles.modalScroll} showsVerticalScrollIndicator={false}>
                {Object.entries(compsBySport).map(([sport, comps]) => (
                  <View key={sport}>
                    <Text style={styles.sportGroupLabel}>
                      {SPORT_ICONS[sport] ?? '🏅'} {sport.charAt(0).toUpperCase() + sport.slice(1)}
                    </Text>
                    {comps.map((c) => {
                      const selected = selectedIds.has(c.id);
                      return (
                        <Pressable key={c.id} style={[styles.compItem, selected && styles.compItemSelected]} onPress={() => toggleComp(c.id)}>
                          <View style={[styles.checkbox, selected && styles.checkboxActive]}>
                            {selected && <Text style={styles.checkmark}>✓</Text>}
                          </View>
                          <View style={styles.compItemInfo}>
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
              style={[styles.saveBtn, saving && { opacity: 0.5 }]}
              onPress={saveCompetitions}
              disabled={saving}
              activeOpacity={0.8}
            >
              {saving
                ? <ActivityIndicator color={colors.bg} />
                : <Text style={styles.saveBtnText}>Enregistrer ({selectedIds.size} sélectionnée{selectedIds.size > 1 ? 's' : ''})</Text>
              }
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  safe:             { flex: 1, backgroundColor: colors.bg },
  loadingContainer: { flex: 1, backgroundColor: colors.bg, justifyContent: 'center', alignItems: 'center' },

  header:      { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.sm, gap: spacing.md },
  backBtn:     { width: 36, height: 36, borderRadius: radius.md, backgroundColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  backArrow:   { fontSize: 18, color: colors.t1, fontWeight: '700' },
  headerTitle: { fontSize: 22, fontWeight: '900', color: colors.t1, flex: 1 },

  scrollContent: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xl * 2, gap: spacing.lg },

  infoCard:  { backgroundColor: colors.s2, borderRadius: radius.lg, padding: spacing.md, borderWidth: 1, borderColor: colors.border },
  badgeRow:  { flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap', alignItems: 'center' },
  badge:     { paddingHorizontal: spacing.sm, paddingVertical: 3, borderRadius: radius.full, backgroundColor: colors.s3, borderWidth: 1, borderColor: colors.borderL },
  badgeText: { fontSize: 10, fontWeight: '700', color: colors.t2 },
  badgeBlue: { backgroundColor: colors.blueDim, borderColor: colors.blueBorder },
  badgeTextBlue: { color: colors.blue },
  codeChip:  { paddingHorizontal: spacing.sm, paddingVertical: 3, borderRadius: radius.sm, backgroundColor: colors.cyanDim, borderWidth: 1, borderColor: colors.cyanBorder },
  codeChipText: { fontSize: 10, fontWeight: '700', color: colors.cyan, letterSpacing: 1 },

  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionLabel:  { fontSize: 10, fontWeight: '700', letterSpacing: 1.2, textTransform: 'uppercase', color: colors.t3 },
  editBtn:       { paddingHorizontal: spacing.sm, paddingVertical: 3, borderRadius: radius.sm, backgroundColor: colors.cyanDim, borderWidth: 1, borderColor: colors.cyanBorder },
  editBtnText:   { fontSize: 11, fontWeight: '700', color: colors.cyan },

  compTags:   { flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' },
  compTag:    { paddingHorizontal: spacing.sm, paddingVertical: 4, borderRadius: radius.full, backgroundColor: colors.s3, borderWidth: 1, borderColor: colors.borderL },
  compTagText:{ fontSize: 11, fontWeight: '600', color: colors.t2 },

  emptyComps:    { alignItems: 'center', padding: spacing.xl, gap: spacing.md, backgroundColor: colors.s2, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border },
  emptyCompsText:{ fontSize: 14, color: colors.t3 },
  configureBtn:  { paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, borderRadius: radius.md, backgroundColor: colors.cyan },
  configureBtnText: { fontSize: 13, fontWeight: '800', color: colors.bg },

  matchdayBtn:     { alignItems: 'center', paddingVertical: spacing.md, borderRadius: radius.full, backgroundColor: colors.cyan },
  matchdayBtnText: { fontSize: 13, fontWeight: '800', color: colors.bg },

  lbRow:       { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border },
  lbRank:      { width: 28, fontSize: 14, fontWeight: '900', textAlign: 'center' },
  lbAvatar:    { width: 30, height: 30, borderRadius: 15, backgroundColor: colors.cyanDim, justifyContent: 'center', alignItems: 'center' },
  lbAvatarText:{ fontSize: 12, fontWeight: '800', color: colors.cyan },
  lbName:      { flex: 1, fontSize: 13, fontWeight: '600', color: colors.t1 },
  lbPts:       { fontSize: 14, fontWeight: '800', color: colors.cyan },

  rulesBtn:     { borderWidth: 1, borderColor: colors.cyanBorder, borderRadius: radius.md, paddingVertical: spacing.md, alignItems: 'center', backgroundColor: colors.cyanDim },
  rulesBtnText: { fontSize: 13, fontWeight: '700', color: colors.cyan },
  leaveBtn:     { borderWidth: 1, borderColor: colors.redBorder, borderRadius: radius.md, paddingVertical: spacing.lg, alignItems: 'center', backgroundColor: colors.redDim },
  leaveBtnText: { fontSize: 14, fontWeight: '700', color: colors.red },
  deleteBtn:    { borderWidth: 1, borderColor: colors.redBorder, borderRadius: radius.md, paddingVertical: spacing.lg, alignItems: 'center', backgroundColor: colors.redDim },
  deleteBtnText:{ fontSize: 14, fontWeight: '700', color: colors.red },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  modalSheet:   { backgroundColor: colors.s2, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, paddingBottom: 32, maxHeight: '80%' },
  modalHeader:  { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: spacing.xl, borderBottomWidth: 1, borderBottomColor: colors.border },
  modalTitle:   { fontSize: 18, fontWeight: '900', color: colors.t1 },
  modalClose:   { fontSize: 18, color: colors.t3, padding: spacing.xs },
  modalLoader:  { marginVertical: 40 },
  modalScroll:  { paddingHorizontal: spacing.lg, paddingTop: spacing.sm },

  sportGroupLabel: { fontSize: 12, fontWeight: '800', color: colors.t3, textTransform: 'uppercase', marginTop: spacing.lg, marginBottom: spacing.sm },
  compItem:        { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, borderRadius: radius.md, marginBottom: spacing.xs, backgroundColor: colors.s3 },
  compItemSelected:{ backgroundColor: colors.cyanDim, borderWidth: 1, borderColor: colors.cyanBorder },
  compItemInfo:    { flex: 1 },
  compItemName:    { fontSize: 14, fontWeight: '700', color: colors.t1 },
  compItemCountry: { fontSize: 11, color: colors.t3, marginTop: 1 },
  checkbox:        { width: 22, height: 22, borderRadius: radius.sm, borderWidth: 2, borderColor: colors.borderL, justifyContent: 'center', alignItems: 'center' },
  checkboxActive:  { borderColor: colors.cyan, backgroundColor: colors.cyan },
  checkmark:       { fontSize: 12, fontWeight: '900', color: colors.bg },
  saveBtn:         { marginHorizontal: spacing.lg, marginTop: spacing.lg, backgroundColor: colors.cyan, borderRadius: radius.lg, paddingVertical: spacing.lg, alignItems: 'center' },
  saveBtnText:     { fontSize: 15, fontWeight: '900', color: colors.bg },
});

export default LeagueDetailScreen;
