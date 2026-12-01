import React from 'react';
import { Text } from 'react-native';
import { colors } from '../../theme/colors';

interface WordmarkProps {
  size?: number;
}

export const Wordmark: React.FC<WordmarkProps> = ({ size = 24 }) => (
  <Text style={{ fontSize: size * 0.78, fontWeight: '700', letterSpacing: size * 0.16, color: colors.t1 }}>
    MATCH <Text style={{ color: colors.cyan }}>FLAIR</Text>
  </Text>
);
