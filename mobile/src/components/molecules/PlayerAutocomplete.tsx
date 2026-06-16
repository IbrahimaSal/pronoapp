import React, { useState, useMemo } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet,
} from 'react-native';
import { colors } from '../../theme/colors';
import { spacing, radius } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import type { CompetitionPlayer } from '../../services/events.service';

interface Props {
  value: string;
  onChange: (name: string) => void;
  players: CompetitionPlayer[];
  filterTeam?: string | null;
  placeholder?: string;
}

export const PlayerAutocomplete: React.FC<Props> = ({
  value,
  onChange,
  players,
  filterTeam,
  placeholder = 'Nom du joueur (optionnel)',
}) => {
  const [focused, setFocused] = useState(false);

  const suggestions = useMemo(() => {
    if (!focused || value.length < 1) return [];
    const pool = filterTeam
      ? players.filter((p) => p.teamName.toLowerCase() === filterTeam.toLowerCase())
      : players;
    const query = value.toLowerCase();
    return pool
      .filter((p) => p.name.toLowerCase().includes(query))
      .slice(0, 6);
  }, [focused, value, players, filterTeam]);

  const isOpen = focused && suggestions.length > 0;

  return (
    <View style={[styles.wrapper, isOpen && styles.wrapperOpen]}>
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={onChange}
        onFocus={() => setFocused(true)}
        onBlur={() => setTimeout(() => setFocused(false), 150)}
        placeholder={players.length > 0 ? placeholder : `${placeholder} (saisie libre)`}
        placeholderTextColor={colors.borderL}
        autoCorrect={false}
        autoCapitalize="words"
      />
      {isOpen && (
        <View style={styles.dropdown}>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            nestedScrollEnabled
            style={{ maxHeight: 200 }}
          >
            {suggestions.map((p, i) => (
              <TouchableOpacity
                key={`${p.name}-${i}`}
                style={[styles.suggestion, i < suggestions.length - 1 && styles.suggestionBorder]}
                onPress={() => { onChange(p.name); setFocused(false); }}
                activeOpacity={0.7}
              >
                <Text style={styles.suggestionName} numberOfLines={1}>{p.name}</Text>
                <Text style={styles.suggestionMeta}>
                  {[p.number ? `#${p.number}` : null, p.position].filter(Boolean).join(' · ')}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper:          { zIndex: 1 },
  // When open: elevate the whole wrapper above every sibling (Android elevation + iOS zIndex)
  wrapperOpen:      { zIndex: 9999, elevation: 99 },
  input:            { backgroundColor: colors.s1, borderRadius: radius.md, borderWidth: 1, borderColor: colors.borderL, color: colors.t1, fontSize: 13, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  dropdown:         { position: 'absolute', top: '100%', left: 0, right: 0, backgroundColor: colors.s2, borderRadius: radius.md, borderWidth: 1, borderColor: colors.cyan, marginTop: 2, zIndex: 9999, elevation: 99, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.4, shadowRadius: 6 },
  suggestion:       { paddingHorizontal: spacing.md, paddingVertical: 10 },
  suggestionBorder: { borderBottomWidth: 1, borderBottomColor: colors.borderL },
  suggestionName:   { fontSize: 14, fontWeight: '700', color: colors.t1 },
  suggestionMeta:   { ...typography.caption, color: colors.t3, marginTop: 1 },
});
