/**
 * Microsoft Authentication Configuration (MSAL)
 *
 * ⚠️ IMPORTANT: Vous devez remplacer CLIENT_ID par votre vrai Application (client) ID
 * depuis Azure Portal > Microsoft Entra ID > App registrations
 *
 * Instructions:
 * 1. Aller sur https://portal.azure.com
 * 2. Naviguer vers "Microsoft Entra ID" > "App registrations"
 * 3. Créer une nouvelle application (ou utiliser une existante)
 * 4. Copier l'"Application (client) ID"
 * 5. Configurer le redirect URI: msauth.com.pronoapp://auth
 */

export const MICROSOFT_CONFIG = {
  // Application (client) ID from Azure Portal
  CLIENT_ID: 'f6c33105-8eb7-4693-a69a-b68546c91b24',

  // Redirect URI (must match Azure AD configuration)
  // For WebView: use http://localhost/auth (works without SSL)
  REDIRECT_URI: 'http://localhost/auth',

  // Tenant ID (or 'common' for multi-tenant, 'organizations', 'consumers')
  TENANT_ID: 'common',

  // Authority URL
  AUTHORITY: 'https://login.microsoftonline.com/common',

  // Scopes requested
  scopes: ['openid', 'profile', 'email', 'User.Read'],
};
