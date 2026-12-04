import type { MetadataRoute } from 'next';
import { webTexts } from '@matchflair/i18n/web';

// Application installable (ajout à l'écran d'accueil) : ouverte en plein écran sur l'accueil joueur. Couleurs du
// fond du thème (--bg), icônes tirées de l'icône du Play Store.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: webTexts.marque.nom,
    short_name: webTexts.marque.nom,
    description: webTexts.marque.description,
    lang: 'fr',
    start_url: '/accueil',
    scope: '/',
    display: 'standalone',
    background_color: '#080c12',
    theme_color: '#080c12',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    ],
  };
}
