/**
 * Palette de couleurs de l'application
 * Respecte strictement la charte graphique définie
 */

export const colors = {
  // Couleurs primaires
  primary: '#00D9FF',        // Cyan - boutons d'action primaires
  secondary: '#D946EF',      // Violet/Magenta - éléments secondaires
  tertiary: '#E91E63',       // Rose/Magenta - bouton connexion

  // Arrière-plans
  background: '#000000',     // Noir - arrière-plan principal
  surface: '#0a0e27',        // Légèrement plus clair pour les surfaces
  card: '#1a1a1a',          // Cartes et conteneurs
  input: '#2A2A2A',         // Gris foncé - inputs

  // Texte
  text: '#FFFFFF',           // Blanc - texte principal
  textSecondary: '#666666',  // Gris clair - texte secondaire
  textTertiary: '#999999',   // Gris plus clair

  // Bordures
  border: '#333333',
  inputBorder: '#404040',

  // États
  success: '#4CAF50',
  warning: '#FF9800',
  error: '#F44336',
  info: '#2196F3',

  // Transparence
  transparent: 'transparent',
  overlay: 'rgba(0, 0, 0, 0.5)',
} as const;

export type Colors = typeof colors;
