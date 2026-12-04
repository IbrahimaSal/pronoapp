'use client';

import { useEffect, useRef } from 'react';
import styles from './scroll-strip.module.css';

// Bande défilant horizontalement (jours, onglets) : à l'affichage, l'élément courant (aria-current) est centré dans
// la bande, sans faire défiler la page. Avec `roving`, seul l'élément courant est dans l'ordre de tabulation et les
// flèches gauche / droite passent d'un lien à l'autre (une saison compte des dizaines de jours à traverser sinon).
export function ScrollStrip({
  label,
  className,
  roving = false,
  children,
}: {
  label: string;
  className?: string;
  roving?: boolean;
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
    <nav
      ref={ref}
      aria-label={label}
      className={className ? `${styles.strip} ${className}` : styles.strip}
      onKeyDown={
        roving
          ? (event) => {
              if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
              const links = [...(ref.current?.querySelectorAll<HTMLAnchorElement>('a') ?? [])];
              const index = links.indexOf(document.activeElement as HTMLAnchorElement);
              const next = links[index + (event.key === 'ArrowRight' ? 1 : -1)];
              if (index < 0 || !next) return;
              event.preventDefault();
              links[index].tabIndex = -1;
              next.tabIndex = 0;
              next.focus();
            }
          : undefined
      }
    >
      {children}
    </nav>
  );
}
