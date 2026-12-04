'use client';

import { useEffect, useRef } from 'react';
import styles from './scroll-strip.module.css';

// Bande défilant horizontalement (jours, onglets) : à l'affichage, l'élément courant (aria-current) est centré dans
// la bande, sans faire défiler la page.
export function ScrollStrip({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const strip = ref.current;
    const current = strip?.querySelector<HTMLElement>('[aria-current]');
    if (!strip || !current) return;
    const stripBox = strip.getBoundingClientRect();
    const currentBox = current.getBoundingClientRect();
    strip.scrollLeft += currentBox.left - stripBox.left - (stripBox.width - currentBox.width) / 2;
  });

  return (
    <nav ref={ref} aria-label={label} className={className ? `${styles.strip} ${className}` : styles.strip}>
      {children}
    </nav>
  );
}
