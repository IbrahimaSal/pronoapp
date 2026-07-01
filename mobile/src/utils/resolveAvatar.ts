import { AVATAR_LIST } from '../assets/avatars/avatarList';

type AvatarSource = number | { uri: string };

// ID local (ex: "i005") → asset bundlé ; URL externe → { uri }
export function resolveAvatar(avatarUrl: string | null | undefined): AvatarSource | null {
  if (!avatarUrl) return null;
  const local = AVATAR_LIST.find(a => a.id === avatarUrl);
  if (local) return local.source;
  return { uri: avatarUrl };
}
