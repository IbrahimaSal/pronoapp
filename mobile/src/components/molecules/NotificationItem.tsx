import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors } from '../../theme/colors';
import { radius, spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';

interface NotificationItemProps {
  icon:         string;
  title:        string;
  description:  string;
  time:         string;
  unread?:      boolean;
  onPress?:     () => void;
}

export const NotificationItem: React.FC<NotificationItemProps> = ({
  icon, title, description, time, unread, onPress,
}) => (
  <TouchableOpacity
    style={[styles.row, unread && styles.unread]}
    onPress={onPress}
    activeOpacity={onPress ? 0.7 : 1}
    disabled={!onPress}
  >
    <View style={styles.iconWrap}>
      <Text style={styles.icon}>{icon}</Text>
      {unread && <View style={styles.dot} />}
    </View>
    <View style={styles.content}>
      <View style={styles.header}>
        <Text style={styles.title} numberOfLines={1}>{title}</Text>
        <Text style={styles.time}>{time}</Text>
      </View>
      <Text style={styles.description} numberOfLines={2}>{description}</Text>
    </View>
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  row:        { flexDirection: 'row', gap: spacing.sm, paddingVertical: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  unread:     { backgroundColor: 'rgba(0,229,255,0.03)' },
  iconWrap:   { position: 'relative' },
  icon:       { fontSize: 24, width: 32, textAlign: 'center' },
  dot:        { position: 'absolute', top: 0, right: -2, width: 8, height: 8, borderRadius: radius.full, backgroundColor: colors.cyan },
  content:    { flex: 1, gap: 3 },
  header:     { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title:      { ...typography.body, color: colors.t1, fontWeight: '600', flex: 1 },
  time:       { ...typography.caption, color: colors.t3 },
  description:{ ...typography.caption, color: colors.t2 },
});
