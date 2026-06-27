import React from 'react';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { EmptyState } from '../molecules/EmptyState';
import { LeaderboardRow } from '../molecules/LeaderboardRow';

interface LeaderboardEntry {
  userId:  string;
  name:    string;
  points:  number;
  rank:    number;
  delta?:  number;
}

interface LeaderboardTableProps {
  entries:        LeaderboardEntry[];
  currentUserId?: string;
  loading?:       boolean;
}

export const LeaderboardTable: React.FC<LeaderboardTableProps> = ({
  entries, currentUserId, loading,
}) => {
  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.cyan} />
      </View>
    );
  }

  if (!entries.length) {
    return <EmptyState icon="🏆" title="Classement vide" subtitle="Aucun joueur classé pour le moment." />;
  }

  return (
    <FlatList
      data={entries}
      keyExtractor={e => e.userId}
      renderItem={({ item }) => (
        <LeaderboardRow
          rank={item.rank}
          name={item.name}
          points={item.points}
          delta={item.delta}
          isCurrentUser={item.userId === currentUserId}
        />
      )}
      contentContainerStyle={styles.list}
      showsVerticalScrollIndicator={false}
    />
  );
};

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: spacing.xxl },
  list:   { paddingHorizontal: spacing.md, paddingBottom: spacing.xxl },
});
