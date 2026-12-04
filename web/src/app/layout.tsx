import type { Metadata, Viewport } from 'next';
import { DM_Mono, Outfit } from 'next/font/google';
import { webTexts } from '@matchflair/i18n/web';
import './global.css';

const outfit = Outfit({
  subsets: ['latin'],
  variable: '--font-outfit',
});

// Pas encore utilisée par une page publique : chargée à la demande, sans préchargement.
const dmMono = DM_Mono({
  subsets: ['latin'],
  weight: '400',
  variable: '--font-dm-mono',
  preload: false,
});

export const metadata: Metadata = {
  title: {
    default: webTexts.marque.nom,
    template: `%s · ${webTexts.marque.nom}`,
  },
};

export const viewport: Viewport = {
  // Même valeur que --bg dans global.css.
  themeColor: '#080c12',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fr" className={`${outfit.variable} ${dmMono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
