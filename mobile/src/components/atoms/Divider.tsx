import React from 'react';
import { StyleSheet, View } from 'react-native';
import { colors } from '../../theme/colors';

interface DividerProps {
  color?: string;
  marginVertical?: number;
}

export const Divider: React.FC<DividerProps> = ({ color = colors.border, marginVertical = 8 }) => (
  <View style={[styles.line, { backgroundColor: color, marginVertical }]} />
);

const styles = StyleSheet.create({
  line: { height: 1, width: '100%' },
});
