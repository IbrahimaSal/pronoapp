import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { leaguesService } from '../services/leagues.service';
import { BackButton } from '../components/atoms';
import type { League } from '@matchflair/shared-types/league.types';
import { colors } from '../theme/colors';
import { spacing, radius } from '../theme/spacing';

const MyLeaguesScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<any>>();
  const [leagues, setLeagues] = useState<League[]>([]);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      loadLeagues();
    }, []),
  );

  const loadLeagues = async () => {
    try {
      const data = await leaguesService.getMyLeagues();
      setLeagues(data);
    } catch (error) {
      console.error('Failed to load leagues:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <BackButton onPress={() => navigation.goBack()} />
        <Text style={styles.headerTitle}>Mes Leagues</Text>
      </View>

      <View style={styles.actions}>
        <TouchableOpacity
          style={styles.actionPrimary}
          onPress={() => navigation.navigate('CreateLeague')}
          activeOpacity={0.7}
        >
          <Text style={styles.actionPrimaryText}>+ Créer</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.actionSecondary}
          onPress={() => navigation.navigate('JoinLeague')}
          activeOpacity={0.7}
        >
          <Text style={styles.actionSecondaryText}>🔗 Rejoindre</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color={colors.cyan} style={styles.loader} />
      ) : (
        <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
          {leagues.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyIcon}>🏆</Text>
              <Text style={styles.emptyTitle}>Pas encore de league</Text>
              <Text style={styles.emptyText}>Créez ou rejoignez une ligue pour commencer</Text>
            </View>
          ) : (
            leagues.map((league) => (
              <TouchableOpacity
                key={league.id}
                style={styles.leagueCard}
                onPress={() => navigation.navigate('LeagueDetail', { leagueId: league.id })}
                activeOpacity={0.7}
              >
                <View style={styles.leagueHeader}>
                  <View style={styles.avatar}>
                    <Text style={styles.avatarText}>{league.name.charAt(0)}</Text>
                  </View>
                  <View style={styles.leagueInfo}>
                    <Text style={styles.leagueName}>{league.name}</Text>
                    {league.description && (
                      <Text style={styles.leagueDesc} numberOfLines={1}>
                        {league.description}
                      </Text>
                    )}
                  </View>
                  <View style={styles.typeBadge}>
                    <Text style={styles.typeText}>{league.type}</Text>
                  </View>
                </View>
                {league.inviteCode && (
                  <View style={styles.codeRow}>
                    <Text style={styles.codeLabel}>Code:</Text>
                    <Text style={styles.codeValue}>{league.inviteCode}</Text>
                  </View>
                )}
              </TouchableOpacity>
            ))
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe:          { flex: 1, backgroundColor: colors.bg },
  loader:        { marginTop: spacing.xl * 2 },
  header:        { paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.md, gap: spacing.sm },
  headerTitle:   { fontSize: 28, fontWeight: '900', color: colors.t1 },
  actions:       { flexDirection: 'row', paddingHorizontal: spacing.lg, gap: spacing.md, marginBottom: spacing.lg },
  actionPrimary: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 14, borderRadius: radius.full, backgroundColor: colors.cyan },
  actionPrimaryText:   { fontSize: 15, fontWeight: '800', color: colors.bg },
  actionSecondary:     { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 14, borderRadius: radius.full, backgroundColor: colors.cyanDim, borderWidth: 1, borderColor: colors.cyanBorder },
  actionSecondaryText: { fontSize: 15, fontWeight: '700', color: colors.cyan },
  scroll:        { flex: 1 },
  scrollContent: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xl, gap: spacing.md },
  emptyState:    { alignItems: 'center', paddingTop: 60, gap: spacing.sm },
  emptyIcon:     { fontSize: 48 },
  emptyTitle:    { fontSize: 20, fontWeight: '900', color: colors.t1 },
  emptyText:     { fontSize: 14, color: colors.t2, textAlign: 'center' },
  leagueCard:    { backgroundColor: colors.s3, borderRadius: radius.lg, padding: spacing.lg, borderWidth: 1, borderColor: colors.border },
  leagueHeader:  { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  avatar:        { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.cyanDim, justifyContent: 'center', alignItems: 'center' },
  avatarText:    { fontSize: 18, fontWeight: '900', color: colors.cyan },
  leagueInfo:    { flex: 1 },
  leagueName:    { fontSize: 15, fontWeight: '700', color: colors.t1 },
  leagueDesc:    { fontSize: 12, color: colors.t2, marginTop: 2 },
  typeBadge:     { paddingHorizontal: spacing.sm, paddingVertical: 3, borderRadius: radius.full, backgroundColor: colors.border },
  typeText:      { fontSize: 10, fontWeight: '700', color: colors.t2 },
  codeRow:       { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.md, paddingTop: spacing.md, borderTopWidth: 1, borderTopColor: colors.border },
  codeLabel:     { fontSize: 12, color: colors.t3 },
  codeValue:     { fontSize: 13, fontWeight: '900', color: colors.cyan, letterSpacing: 1.5 },
});

export default MyLeaguesScreen;
