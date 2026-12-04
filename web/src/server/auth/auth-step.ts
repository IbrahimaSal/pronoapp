import { webTexts } from '@matchflair/i18n/web';
import {
  EMAIL_NOT_VERIFIED,
  RESEND_COOLDOWN_S,
  type CheckEmailResponse,
} from '@matchflair/shared-types/auth.types';
import { apiErrorCode, apiMessage, type ApiResult } from '../api/api-result';

const texts = webTexts.connexion;

export type AuthStep = 'email' | 'motDePasse' | 'compteGoogle' | 'nouveau' | 'nouveauGmail' | 'code';

export type AuthAction = 'login' | 'register' | 'verify' | 'resend' | 'google';

// Réponse d'une action de /connexion : étape suivante, message, délai de renvoi ou code renvoyé.
export type AuthReply = { step: AuthStep } | { message: string } | { attendre: number } | { renvoye: true };

// Même règle que le mobile (AuthChoiceScreen).
export function isGoogleMailbox(email: string): boolean {
  return /@(gmail|googlemail)\.com$/i.test(email.trim());
}

export function stepForEmail(email: string, check: CheckEmailResponse): AuthStep {
  if (check.exists) return check.hasPassword ? 'motDePasse' : 'compteGoogle';
  return isGoogleMailbox(email) ? 'nouveauGmail' : 'nouveau';
}

const SUSPENDED_PREFIX = 'Votre compte a été suspendu';

export function interpretAuthError(action: AuthAction, result: ApiResult | null): AuthReply {
  const unavailable = { message: texts.erreurs.indisponible };
  if (!result || result.status >= 500) return unavailable;

  const message = apiMessage(result.body);
  if (message?.startsWith(SUSPENDED_PREFIX)) return { message };

  switch (action) {
    case 'login':
      if (result.status === 403 && apiErrorCode(result.body) === EMAIL_NOT_VERIFIED) return { step: 'code' };
      if (result.status === 401) return { message: texts.erreurs.identifiants };
      break;
    case 'verify':
      // Messages écrits en français pour l'utilisateur par l'API (email-verification.service.ts).
      if (result.status === 400) return { message: message ?? texts.erreurs.codeIncorrect };
      break;
    case 'resend': {
      if (result.status !== 429) return { message: texts.code.renvoiImpossible };
      const retryAfter = (result.body as { retryAfter?: unknown } | null)?.retryAfter;
      return { attendre: typeof retryAfter === 'number' ? retryAfter : RESEND_COOLDOWN_S };
    }
    case 'google':
      return { message: texts.erreurs.google };
    case 'register':
      // 400 (mot de passe refusé) et 409 (email pris) : messages écrits en français pour l'utilisateur par l'API.
      if ((result.status === 400 || result.status === 409) && message) return { message };
      break;
  }
  return unavailable;
}
