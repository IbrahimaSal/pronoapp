'use server';

import { redirect } from 'next/navigation';
import { webTexts } from '@matchflair/i18n/web';
import type { AuthResponse, CheckEmailResponse } from '@matchflair/shared-types/auth.types';
import type { ApiResult } from '../../server/api/api-result';
import { requestApi } from '../../server/api/request-api';
import { interpretAuthError, stepForEmail, type AuthReply } from '../../server/auth/auth-step';
import { safeReturnPath } from '../../server/auth/return-path';
import { serverConfig } from '../../server/config';
import { ServiceUnavailableError } from '../../server/session/errors';
import { startSession } from '../../server/session/session';

// Actions publiques : elles ouvrent une session, il n'y en a pas encore à vérifier. Chaque entrée est revalidée
// ici, le navigateur pouvant envoyer n'importe quoi.

const errors = webTexts.connexion.erreurs;

const EMAIL_PATTERN = /^\S+@\S+\.\S+$/;

function text(value: unknown, max = 320): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

// Email validé, ou la réponse à renvoyer telle quelle.
function parseEmail(raw: unknown): { email: string } | AuthReply {
  const email = text(raw);
  if (!email) return { message: errors.emailVide };
  if (!EMAIL_PATTERN.test(email)) return { message: errors.emailInvalide };
  return { email };
}

// null : l'API ne répond pas.
async function callAuthApi(path: string, body?: unknown): Promise<ApiResult | null> {
  try {
    return await requestApi(fetch, serverConfig().apiUrl, path, body === undefined ? {} : { method: 'POST', body });
  } catch (error) {
    if (error instanceof ServiceUnavailableError) return null;
    throw error;
  }
}

// redirect() lève une exception : il reste hors de tout try.
async function openSession(result: ApiResult, retour: unknown): Promise<never> {
  await startSession(result.body as AuthResponse);
  redirect(safeReturnPath(text(retour, 2_000)));
}

export async function checkEmailAction(rawEmail: unknown): Promise<AuthReply> {
  const parsed = parseEmail(rawEmail);
  if (!('email' in parsed)) return parsed;
  const result = await callAuthApi(`/users/check/email?email=${encodeURIComponent(parsed.email)}`);
  if (result?.status !== 200) return { message: errors.indisponible };
  return { step: stepForEmail(parsed.email, result.body as CheckEmailResponse) };
}

export async function loginAction(rawEmail: unknown, rawPassword: unknown, retour: unknown): Promise<AuthReply> {
  const parsed = parseEmail(rawEmail);
  if (!('email' in parsed)) return parsed;
  const password = typeof rawPassword === 'string' ? rawPassword.slice(0, 100) : '';
  if (!password) return { message: errors.motDePasseVide };

  const result = await callAuthApi('/auth/login', { email: parsed.email, password });
  if (result?.status === 200) return openSession(result, retour);
  return interpretAuthError('login', result);
}

export async function registerAction(
  rawEmail: unknown,
  rawPassword: unknown,
  rawConfirmation: unknown,
  accepted: unknown,
): Promise<AuthReply> {
  const parsed = parseEmail(rawEmail);
  if (!('email' in parsed)) return parsed;
  const password = typeof rawPassword === 'string' ? rawPassword : '';
  if (!password) return { message: errors.motDePasseVide };
  if (password !== rawConfirmation) return { message: errors.motsDePasseDifferents };
  // Le bouton est inactif sans les conditions cochées : ce cas ne vient que d'une requête forgée.
  if (accepted !== true) return { message: webTexts.connexion.nouveau.conditions };

  const result = await callAuthApi('/auth/register', { email: parsed.email, password });
  if (result?.status === 201) return { step: 'code' };
  return interpretAuthError('register', result);
}

export async function verifyCodeAction(rawEmail: unknown, rawCode: unknown, retour: unknown): Promise<AuthReply> {
  const parsed = parseEmail(rawEmail);
  if (!('email' in parsed)) return parsed;
  const code = text(rawCode, 6);
  if (!/^\d{6}$/.test(code)) return { message: errors.codeIncorrect };

  const result = await callAuthApi('/auth/verify-email', { email: parsed.email, code });
  if (result?.status === 200) return openSession(result, retour);
  return interpretAuthError('verify', result);
}

export async function resendCodeAction(rawEmail: unknown): Promise<AuthReply> {
  const parsed = parseEmail(rawEmail);
  if (!('email' in parsed)) return parsed;

  const result = await callAuthApi('/auth/resend-code', { email: parsed.email });
  if (result?.status === 202) return { renvoye: true };
  return interpretAuthError('resend', result);
}

export async function googleAction(rawIdToken: unknown, retour: unknown): Promise<AuthReply> {
  const idToken = text(rawIdToken, 4_096);
  if (!idToken) return { message: errors.google };

  const result = await callAuthApi('/auth/google', { idToken });
  if (result?.status === 200) return openSession(result, retour);
  return interpretAuthError('google', result);
}
