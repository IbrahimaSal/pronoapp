// TU (US-103) : image d'avatar seulement pour un identifiant de la liste du mobile.

import { describe, expect, it } from 'vitest';
import { AVATAR_IDS, avatarSrc } from './avatars';

describe('avatarSrc', () => {
  it('chemin public pour un identifiant connu, null sinon', () => {
    expect(avatarSrc(AVATAR_IDS[0])).toBe(`/avatars/${AVATAR_IDS[0]}.webp`);
    expect(avatarSrc('../../etc/passwd')).toBeNull();
    expect(avatarSrc('https://exemple.com/a.png')).toBeNull();
    expect(avatarSrc(null)).toBeNull();
  });

  it('190 avatars, sans doublon', () => {
    expect(AVATAR_IDS.length).toBe(190);
    expect(new Set(AVATAR_IDS).size).toBe(190);
  });
});
