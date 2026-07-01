import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AVATAR_LIST } from '../assets/avatars/avatarList';
import { authService } from '../services/auth.service';

export const AVATAR_ID_KEY = '@pronoapp:avatarId';

interface AvatarContextType {
  avatarId:       string | null;
  avatarSource:   number | null;
  updateAvatarId: (id: string | null) => Promise<void>;
}

const AvatarContext = createContext<AvatarContextType>({
  avatarId:       null,
  avatarSource:   null,
  updateAvatarId: async () => {},
});

export const AvatarProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [avatarId, setAvatarId] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      // 1. Charger depuis AsyncStorage (rapide, évite le flash)
      const local = await AsyncStorage.getItem(AVATAR_ID_KEY);
      if (local) {
        setAvatarId(local);
        return;
      }
      // 2. Aucun avatar local → tenter de récupérer depuis le profil serveur
      try {
        const user = await authService.getCurrentUser();
        if (user.avatarUrl) {
          setAvatarId(user.avatarUrl);
          await AsyncStorage.setItem(AVATAR_ID_KEY, user.avatarUrl);
        }
      } catch {
        // non authentifié ou réseau — silencieux
      }
    })();
  }, []);

  const avatarSource = avatarId
    ? (AVATAR_LIST.find(a => a.id === avatarId)?.source ?? null)
    : null;

  const updateAvatarId = useCallback(async (id: string | null) => {
    setAvatarId(id);
    if (id) await AsyncStorage.setItem(AVATAR_ID_KEY, id);
    else await AsyncStorage.removeItem(AVATAR_ID_KEY);
    // Persister sur le serveur (silencieux si erreur)
    authService.updateAvatar(id).catch(() => {});
  }, []);

  return (
    <AvatarContext.Provider value={{ avatarId, avatarSource, updateAvatarId }}>
      {children}
    </AvatarContext.Provider>
  );
};

export const useAvatar = () => useContext(AvatarContext);
