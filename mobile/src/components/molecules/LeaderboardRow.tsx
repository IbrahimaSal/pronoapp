import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import { resolveAvatar } from '../../utils/resolveAvatar';

interface LeaderboardRowProps {
  rank:           number;
  name:           string;
  points:         number;
  delta?:         number;
  isCurrentUser?: boolean;
  avatarSource?:  number;
  avatarUrl?:     string | null;
}

const RANK_COLOR: Record<number, string> = {
  1: colors.gold, 2: colors.t2, 3: colors.orange,
};

export const LeaderboardRow: React.FC<LeaderboardRowProps> = ({
  rank, name, points, delta, isCurrentUser = false, avatarSource, avatarUrl,
}) => {
  const source = isCurrentUser && avatarSource
    ? avatarSource
    : resolveAvatar(avatarUrl);

  return (
    <View style={[styles.row, isCurrentUser && styles.highlighted]}>
      <Text style={[styles.rank, { color: RANK_COLOR[rank] ?? colors.t3 }]}>{rank}</Text>
      {source ? (
        <Image source={source} style={styles.avatar} />
      ) : (
        <View style={[styles.initialsCircle, isCurrentUser && styles.initialsCircleSelf]}>
          <Text style={[styles.initialsText, isCurrentUser && styles.initialsTextSelf]}>
            {(name[0] ?? '?').toUpperCase()}
          </Text>
        </View>
      )}
      <Text style={[styles.name, isCurrentUser && styles.nameSelf]} numberOfLines={1}>{name}</Text>
      {delta != null && (
        <Text style={[styles.delta, delta > 0 ? styles.up : delta < 0 ? styles.down : styles.flat]}>
          {delta > 0 ? `+${delta}` : delta < 0 ? `${delta}` : '—'}
        </Text>
      )}
      <Text style={styles.points}>{points} pts</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  row:                { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border },
  highlighted:        { backgroundColor: 'rgba(0,229,255,0.05)', marginHorizontal: -spacing.md, paddingHorizontal: spacing.md },
  rank:               { ...typography.monoSm, fontWeight: '800', width: 20, textAlign: 'center' },
  avatar:             { width: 28, height: 28, borderRadius: 14 },
  initialsCircle:     { width: 28, height: 28, borderRadius: 14, backgroundColor: colors.s3, justifyContent: 'center', alignItems: 'center' },
  initialsCircleSelf: { backgroundColor: colors.cyanDim },
  initialsText:       { fontSize: 11, fontWeight: '800', color: colors.t3 },
  initialsTextSelf:   { color: colors.cyan },
  name:               { ...typography.body, color: colors.t1, flex: 1 },
  nameSelf:           { color: colors.cyan, fontWeight: '700' },
  points:      { ...typography.mono, color: colors.cyan },
  delta:       { ...typography.caption, fontWeight: '700', paddingHorizontal: 4, paddingVertical: 1, borderRadius: 3 },
  up:          { color: colors.green, backgroundColor: colors.greenDim },
  down:        { color: colors.red,   backgroundColor: colors.redDim },
  flat:        { color: colors.t3 },
});
