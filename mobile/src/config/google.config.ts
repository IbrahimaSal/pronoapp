/**
 * Google Sign-In Configuration
 *
 * ⚠️ IMPORTANT: Vous devez remplacer WEB_CLIENT_ID par votre vrai Client ID
 * depuis Google Cloud Console
 *
 * Voir GOOGLE_OAUTH_SETUP.md pour les instructions complètes
 */

export const GOOGLE_CONFIG = {
  // Web Client ID from Google Cloud Console
  WEB_CLIENT_ID: '860088209326-s92qdi50itcpmkv20evqs2o9u31k8k4p.apps.googleusercontent.com',

  // iOS Client ID from Google Cloud Console
  IOS_CLIENT_ID: '883025424914-g1cogd3rtplomcmth0jsqd4t4t41ebjh.apps.googleusercontent.com',

  // Scopes demandés
  scopes: ['https://www.googleapis.com/auth/userinfo.email', 'https://www.googleapis.com/auth/userinfo.profile'],
};
