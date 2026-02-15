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
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { leaguesService } from '../services/leagues.service';
import { tokenStorage } from '../utils/tokenStorage';
import type { League, LeagueMember } from '../types/league.types';

const LeagueDetailScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<any>>();
  const route = useRoute<any>();
  const { leagueId } = route.params;

  const [league, setLeague] = useState<League | null>(null);
  const [members, setMembers] = useState<LeagueMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, []);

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

  const handleLeaveLeague = () => {
    Alert.alert(
      'Quitter la league',
      'Êtes-vous sûr de vouloir quitter cette league ?',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Quitter',
          style: 'destructive',
          onPress: async () => {
            try {
              await leaguesService.leaveLeague(leagueId);
              navigation.goBack();
            } catch (error) {
              Alert.alert('Erreur', 'Impossible de quitter la league');
            }
          },
        },
      ],
    );
  };

  const handleDeleteLeague = () => {
    Alert.alert(
      'Supprimer la league',
      'Cette action est irréversible. Tous les membres seront retirés.',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            try {
              await leaguesService.deleteLeague(leagueId);
              navigation.goBack();
            } catch (error) {
              Alert.alert('Erreur', 'Impossible de supprimer la league');
            }
          },
        },
      ],
    );
  };

  const getRankColor = (rank: number | null) => {
    if (rank === 1) return '#FFD700';
    if (rank === 2) return '#C0C0C0';
    if (rank === 3) return '#CD7F32';
    return '#FFFFFF';
  };

  const isCreator = league && currentUserId && league.creatorId === currentUserId;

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
          {/* League Info */}
          <View style={styles.infoCard}>
            {league.description && (
              <Text style={styles.description}>{league.description}</Text>
            )}
            <View style={styles.infoRow}>
              <View style={styles.infoItem}>
                <Text style={styles.infoLabel}>Type</Text>
                <Text style={styles.infoValue}>{league.type}</Text>
              </View>
              <View style={styles.infoItem}>
                <Text style={styles.infoLabel}>Membres</Text>
                <Text style={styles.infoValue}>
                  {members.length}{league.maxMembers ? `/${league.maxMembers}` : ''}
                </Text>
              </View>
              {league.inviteCode && (
                <View style={styles.infoItem}>
                  <Text style={styles.infoLabel}>Code</Text>
                  <Text style={styles.codeValue}>{league.inviteCode}</Text>
                </View>
              )}
            </View>
          </View>

          {/* Competitions Section */}
          {league.seasons && league.seasons.length > 0 && (
            <>
              <Text style={styles.sectionTitle}>Compétitions suivies</Text>
              {league.seasons.map((ls) => (
                <View key={ls.id} style={styles.competitionRow}>
                  <Text style={styles.competitionIcon}>
                    {ls.season.competition.sport.icon || '🏅'}
                  </Text>
                  <View style={styles.competitionInfo}>
                    <Text style={styles.competitionName}>{ls.season.competition.name}</Text>
                    <Text style={styles.competitionSeason}>
                      {ls.season.name} — {ls.season.competition.sport.name}
                    </Text>
                  </View>
                  {ls.season.isActive && (
                    <View style={styles.activeBadge}>
                      <Text style={styles.activeBadgeText}>Active</Text>
                    </View>
                  )}
                </View>
              ))}
            </>
          )}

          {/* Leaderboard */}
          <Text style={styles.sectionTitle}>Classement</Text>
          {members.map((member, index) => (
            <View key={member.id} style={styles.memberRow}>
              <Text style={[styles.rank, { color: getRankColor(member.rank ?? index + 1) }]}>
                #{member.rank ?? index + 1}
              </Text>
              <View style={styles.memberAvatar}>
                <Text style={styles.memberInitial}>
                  {member.user.username.charAt(0).toUpperCase()}
                </Text>
              </View>
              <View style={styles.memberInfo}>
                <Text style={styles.memberName}>{member.user.username}</Text>
                <Text style={styles.memberRole}>{member.role}</Text>
              </View>
              <Text style={styles.memberPoints}>{member.totalPoints} pts</Text>
            </View>
          ))}

          {/* Action Buttons */}
          <View style={styles.actionsSection}>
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
  infoCard: {
    backgroundColor: 'rgba(30,41,59,0.9)',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    gap: 12,
  },
  description: { fontSize: 14, color: 'rgba(255,255,255,0.7)' },
  infoRow: { flexDirection: 'row', gap: 16 },
  infoItem: { flex: 1 },
  infoLabel: { fontSize: 10, fontWeight: '700', color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase' },
  infoValue: { fontSize: 16, fontWeight: '700', color: '#FFFFFF', marginTop: 4 },
  codeValue: { fontSize: 16, fontWeight: '900', color: '#22D3EE', marginTop: 4, letterSpacing: 2 },
  sectionTitle: { fontSize: 20, fontWeight: '900', color: '#FFFFFF' },

  // Competitions
  competitionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: 'rgba(30,41,59,0.9)',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  competitionIcon: { fontSize: 24 },
  competitionInfo: { flex: 1 },
  competitionName: { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },
  competitionSeason: { fontSize: 11, color: 'rgba(255,255,255,0.4)', marginTop: 2 },
  activeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: 'rgba(16,185,129,0.2)',
  },
  activeBadgeText: { fontSize: 10, fontWeight: '700', color: '#10B981' },

  // Members
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: 'rgba(30,41,59,0.9)',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  rank: { fontSize: 16, fontWeight: '900', width: 36, textAlign: 'center' },
  memberAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(34,211,238,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  memberInitial: { fontSize: 16, fontWeight: '900', color: '#22D3EE' },
  memberInfo: { flex: 1 },
  memberName: { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },
  memberRole: { fontSize: 10, color: 'rgba(255,255,255,0.4)' },
  memberPoints: { fontSize: 16, fontWeight: '900', color: '#22D3EE' },

  // Action buttons
  actionsSection: { marginTop: 8 },
  leaveButton: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#F97316',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  leaveButtonText: { fontSize: 14, fontWeight: '700', color: '#F97316' },
  deleteButton: {
    backgroundColor: 'rgba(239,68,68,0.15)',
    borderWidth: 1,
    borderColor: '#EF4444',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  deleteButtonText: { fontSize: 14, fontWeight: '700', color: '#EF4444' },
});

export default LeagueDetailScreen;
