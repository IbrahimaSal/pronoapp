import React, { useState } from 'react';
import { Image, View, Text } from 'react-native';
import { getCompetitionLogo } from '../../assets/competitions';

interface CompLogoProps {
  externalId?: string | null;
  logoUrl?:    string | null;
  name:        string;
  size?:       number;
}

export const CompLogo: React.FC<CompLogoProps> = ({ externalId, logoUrl, name, size = 36 }) => {
  const [error, setError] = useState(false);
  const initials = name.split(' ').slice(0, 2).map(w => w[0]?.toUpperCase() ?? '').join('');

  const LocalLogo = getCompetitionLogo(externalId);
  if (LocalLogo) {
    return <LocalLogo width={size} height={size} />;
  }

  if (logoUrl && !error) {
    return (
      <Image
        source={{ uri: logoUrl }}
        style={{ width: size, height: size }}
        resizeMode="contain"
        onError={() => setError(true)}
      />
    );
  }
  return (
    <View style={{
      width: size, height: size, borderRadius: 8,
      backgroundColor: '#475569',
      alignItems: 'center', justifyContent: 'center',
    }}>
      <Text style={{ color: '#F1F5F9', fontSize: size * 0.36, fontWeight: '800' }}>{initials}</Text>
    </View>
  );
};
