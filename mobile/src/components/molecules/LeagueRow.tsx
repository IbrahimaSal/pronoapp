import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors } from '../../theme/colors';
import { radius, spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import { Avatar } from '../atoms/Avatar';
import { Button } from '../atoms/Button';

interface LeagueRowProps {
  name:        string;
  adminName:   string;
  memberCount: number;
  onPress?:    () => void;
  action?:     'join' | 'view';
  onAction?:   () => void;
}

export const LeagueRow: React.FC<LeagueRowProps> = ({
  name, adminName, memberCount, onPress, action, onAction,
}) => (
  <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={onPress ? 0.7 : 1} disabled={!onPress}>
    <Avatar initials={name.slice(0, 2)} size="md" />
    <View style={styles.info}>
      <Text style={styles.name} numberOfLines={1}>{name}</Text>
      <Text style={styles.sub}>{adminName} · {memberCount} membre{memberCount > 1 ? 's' : ''}</Text>
    </View>
    {action && onAction && (
      <Button
        label={action === 'join' ? 'Rejoindre' : 'Voir'}
        onPress={onAction}
        variant={action === 'join' ? 'primary' : 'secondary'}
      />
    )}
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.md,
    backgroundColor: colors.s2, borderRadius: radius.md,
    padding: spacing.md, marginBottom: spacing.sm,
    borderWidth: 1, borderColor: colors.border,
  },
  info: { flex: 1 },
  name: { ...typography.body, fontWeight: '600', color: colors.t1 },
  sub:  { ...typography.caption, color: colors.t2, marginTop: 2 },
});
