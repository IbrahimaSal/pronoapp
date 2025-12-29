/**
 * Palette de couleurs de l'application - Thème Pure Arena
 * Style clair, aéré et professionnel
 */

export const colors = {
  // Couleurs primaires
  primary: '#003366',        // Bleu Marine profond - titres et texte principal
  secondary: '#00AEEF',      // Bleu ciel - accentuation et éléments actifs
  tertiary: '#00AEEF',       // Bleu ciel - bouton connexion

  // Arrière-plans
  background: '#F2F4F7',     // Gris très clair - arrière-plan principal
  surface: '#FFFFFF',        // Blanc - surfaces
  card: '#FFFFFF',           // Blanc - cartes et conteneurs
  input: '#FFFFFF',          // Blanc - inputs

  // Texte
  text: '#003366',           // Bleu Marine - texte principal
  textSecondary: '#666666',  // Gris medium - texte secondaire
  textTertiary: '#999999',   // Gris plus clair

  // Bordures
  border: '#E0E0E0',         // Gris clair pour bordures
  inputBorder: '#CCCCCC',

  // Couleurs de statut par sport
  football: '#00CCFF',       // Cyan
  basketball: '#FF9900',     // Orange
  tennis: '#00FF00',         // Vert pur

  // États
  success: '#4CAF50',
  warning: '#FF9800',
  error: '#F44336',
  info: '#2196F3',

  // Transparence
  transparent: 'transparent',
  overlay: 'rgba(0, 0, 0, 0.3)',
} as const;

export type Colors = typeof colors;
