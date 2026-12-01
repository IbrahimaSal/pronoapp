import { generateUsername } from './generate-username';

const USERNAME_RULE = /^[a-zA-Z0-9_]{3,50}$/;
const fixedSuffix = () => 'ab12cd';

describe('generateUsername', () => {
  it('builds the username from the email local part and a random suffix', () => {
    expect(generateUsername('jean_dupont@orange.fr', fixedSuffix)).toBe('jean_dupont_ab12cd');
  });

  it('drops characters the username rule rejects (dots, plus, dashes)', () => {
    expect(generateUsername('jean.du-pont+prono@gmail.com', fixedSuffix)).toBe('jeandupontprono_ab12cd');
  });

  it('falls back to "user" when the local part has no allowed character', () => {
    expect(generateUsername('...@orange.fr', fixedSuffix)).toBe('user_ab12cd');
  });

  it('always satisfies the username rule, even for a very long local part', () => {
    const username = generateUsername(`${'a'.repeat(80)}@orange.fr`, fixedSuffix);
    expect(username).toMatch(USERNAME_RULE);
  });

  it('produces different usernames for the same email by default', () => {
    expect(generateUsername('jean@orange.fr')).not.toBe(generateUsername('jean@orange.fr'));
  });
});
