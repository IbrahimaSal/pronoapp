'use client';

import Script from 'next/script';
import { useEffect, useRef, useState } from 'react';
import styles from './google-button.module.css';

// Sous-ensemble de Google Identity Services utilisé ici.
interface GoogleIdentity {
  accounts: {
    id: {
      initialize(options: { client_id: string; callback: (response: { credential?: string }) => void }): void;
      renderButton(parent: HTMLElement, options: Record<string, string | number>): void;
    };
  };
}

declare global {
  interface Window {
    google?: GoogleIdentity;
  }
}

// GIS ne doit être initialisé qu'une fois par page ; le bouton affiché à un instant donné reçoit le jeton.
let initialized = false;
let onCredential: ((idToken: string) => void) | null = null;

function initialize(clientId: string) {
  if (!window.google || initialized) return;
  window.google.accounts.id.initialize({
    client_id: clientId,
    callback: ({ credential }) => {
      if (credential) onCredential?.(credential);
    },
  });
  initialized = true;
}

// Bouton officiel « Continuer avec Google » (texte, logo et fenêtre fournis par Google, en français).
export function GoogleButton({
  clientId,
  label,
  onIdToken,
}: {
  clientId: string;
  label: string;
  onIdToken: (idToken: string) => void;
}) {
  const container = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    onCredential = onIdToken;
    return () => {
      if (onCredential === onIdToken) onCredential = null;
    };
  }, [onIdToken]);

  useEffect(() => {
    const element = container.current;
    if (!ready || !element || !window.google) return;
    initialize(clientId);
    // Largeur imposée en pixels par Google, entre 200 et 400.
    const width = Math.max(200, Math.min(400, Math.floor(element.getBoundingClientRect().width)));
    window.google.accounts.id.renderButton(element, {
      type: 'standard',
      theme: 'filled_black',
      size: 'large',
      text: 'continue_with',
      shape: 'pill',
      locale: 'fr',
      width,
    });
  }, [ready, clientId]);

  return (
    <>
      <Script src="https://accounts.google.com/gsi/client" onReady={() => setReady(true)} />
      <div ref={container} className={styles.button} aria-label={label} />
    </>
  );
}
