const SUFFIX_LENGTH = 6;
const MAX_BASE_LENGTH = 50 - SUFFIX_LENGTH - 1;

const randomSuffix = () =>
  Array.from({ length: SUFFIX_LENGTH }, () => Math.floor(Math.random() * 36).toString(36)).join('');

/** Username derived from the email local part, valid for the username rule (3-50, [a-zA-Z0-9_]). */
export function generateUsername(email: string, suffix: () => string = randomSuffix): string {
  const base = email.split('@')[0].replace(/[^a-zA-Z0-9_]/g, '').slice(0, MAX_BASE_LENGTH) || 'user';
  return `${base}_${suffix()}`;
}
