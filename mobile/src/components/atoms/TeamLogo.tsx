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
    // Wrapper View with overflow:hidden so the borderRadius clip lives here,
    // NOT on an ancestor card (overflow:hidden + borderRadius on Android
    // prevents child Image components from rendering).
    return (
      <View style={[styles.imageWrapper, circleStyle]}>
        <Image
          source={{ uri: logoUrl }}
          style={styles.imageFill}
          resizeMode="contain"
          onError={() => setErrored(true)}
        />
      </View>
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
  imageWrapper: { overflow: 'hidden', backgroundColor: colors.borderL },
  imageFill:    { width: '100%', height: '100%' },
  fallback:     { backgroundColor: colors.borderL, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: colors.t3 },
  initials:     { ...typography.label, color: colors.t1 },
});
