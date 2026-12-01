import React, { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { colors } from '../../theme/colors';

interface TeamFlagProps {
  logoUrl?: string | null;
  name: string;
  width?: number;
  height?: number;
}

export const TeamFlag: React.FC<TeamFlagProps> = ({ logoUrl, name, width = 28, height = 19 }) => {
  const [errored, setErrored] = useState(false);

  if (logoUrl && !errored) {
    // Drapeaux de sélections (flagcdn, 3:2) remplissent la boîte ; un écusson de club est affiché en entier, en carré.
    const isNationalFlag = logoUrl.includes('flagcdn.com');
    const crestSide = Math.round((height * 4) / 3);
    const box = isNationalFlag ? { width, height } : { width: crestSide, height: crestSide };
    return (
      <View style={[styles.wrapper, box]}>
        <Image
          source={{ uri: logoUrl }}
          style={styles.image}
          resizeMode={isNationalFlag ? 'cover' : 'contain'}
          onError={() => setErrored(true)}
        />
      </View>
    );
  }

  return (
    <View style={[styles.fallback, { width, height }]}>
      <Text style={styles.initials}>{name.substring(0, 2).toUpperCase()}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper:  { overflow: 'hidden', borderRadius: 2 },
  image:    { width: '100%', height: '100%' },
  fallback: { backgroundColor: colors.border, borderRadius: 2, justifyContent: 'center', alignItems: 'center' },
  initials: { fontSize: 9, fontWeight: '800', color: colors.t1 },
});
