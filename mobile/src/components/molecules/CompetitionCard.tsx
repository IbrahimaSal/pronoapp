import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors } from '../../theme/colors';
import { radius, spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import { Avatar } from '../atoms/Avatar';

interface CompetitionCardProps {
  name:      string;
  country?:  string;
  logoUrl?:  string | null;
  sport?:    string;
  onPress?:  () => void;
}

export const CompetitionCard: React.FC<CompetitionCardProps> = ({
  name, country, logoUrl, sport, onPress,
}) => (
  <TouchableOpacity
    style={styles.card}
    onPress={onPress}
    activeOpacity={onPress ? 0.7 : 1}
    disabled={!onPress}
  >
    {logoUrl ? (
      <Image source={{ uri: logoUrl }} style={styles.logo} defaultSource={undefined} />
    ) : (
      <Avatar initials={name.slice(0, 2)} size="md" />
    )}
    <View style={styles.info}>
      <Text style={styles.name} numberOfLines={1}>{name}</Text>
      {country && <Text style={styles.country}>{country}</Text>}
    </View>
    {sport && <Text style={styles.sport}>{sport}</Text>}
    {onPress && <Text style={styles.chevron}>›</Text>}
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  card:    { flexDirection: 'row', alignItems: 'center', gap: spacing.md, backgroundColor: colors.s2, borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.sm, borderWidth: 1, borderColor: colors.border },
  logo:    { width: 32, height: 32, borderRadius: radius.sm },
  info:    { flex: 1 },
  name:    { ...typography.body, color: colors.t1, fontWeight: '600' },
  country: { ...typography.caption, color: colors.t2, marginTop: 2 },
  sport:   { ...typography.caption, color: colors.t3 },
  chevron: { fontSize: 20, color: colors.t3 },
});
