import React, { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';

interface TeamLogoProps {
  logoUrl?: string | null;
  name: string;
  size?: number;
}

export const TeamLogo: React.FC<TeamLogoProps> = ({ logoUrl, name, size = 32 }) => {
  const [errored, setErrored] = useState(false);

  const circleStyle = { width: size, height: size, borderRadius: size / 2 };

  if (logoUrl && !errored) {
    return (
      <Image
        source={{ uri: logoUrl }}
        style={[styles.image, circleStyle]}
        resizeMode="contain"
        onError={() => setErrored(true)}
      />
    );
  }

  return (
    <View style={[styles.fallback, circleStyle]}>
      <Text style={[styles.initials, { fontSize: Math.round(size * 0.38) }]}>
        {name.substring(0, 2).toUpperCase()}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  image:    { backgroundColor: colors.borderL },
  fallback: { backgroundColor: colors.borderL, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: colors.t3 },
  initials: { ...typography.label, color: colors.t1 },
});
