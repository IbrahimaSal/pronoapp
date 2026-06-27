import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AVATAR_LIST } from '../assets/avatars/avatarList';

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
    AsyncStorage.getItem(AVATAR_ID_KEY).then(id => { if (id) setAvatarId(id); });
  }, []);

  const avatarSource = avatarId
    ? (AVATAR_LIST.find(a => a.id === avatarId)?.source ?? null)
    : null;

  const updateAvatarId = useCallback(async (id: string | null) => {
    setAvatarId(id);
    if (id) await AsyncStorage.setItem(AVATAR_ID_KEY, id);
    else await AsyncStorage.removeItem(AVATAR_ID_KEY);
  }, []);

  return (
    <AvatarContext.Provider value={{ avatarId, avatarSource, updateAvatarId }}>
      {children}
    </AvatarContext.Provider>
  );
};

export const useAvatar = () => useContext(AvatarContext);
