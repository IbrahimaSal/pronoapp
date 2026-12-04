import { apiMessage } from '../api/api-result';

export type JoinErrorKind = 'inconnu' | 'inactive' | 'dejaMembre' | 'complete' | 'erreur';

// Messages de LeaguesService.joinLeague, seuls moyens de distinguer ses refus 400.
const JOIN_MESSAGES: Record<string, JoinErrorKind> = {
  'This league is no longer active': 'inactive',
  'You are already a member of this league': 'dejaMembre',
  'This league is full': 'complete',
};

export function joinErrorKind(status: number, body: unknown): JoinErrorKind {
  if (status === 404) return 'inconnu';
  if (status === 400) return JOIN_MESSAGES[apiMessage(body) ?? ''] ?? 'erreur';
  return 'erreur';
}

const INVITE_CODE = /^[A-Z0-9]{1,8}$/;

// Code d'invitation saisi : majuscules comme sur mobile, 8 lettres ou chiffres au plus.
export function normalizeInviteCode(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const code = raw.trim().toUpperCase();
  return INVITE_CODE.test(code) ? code : null;
}
