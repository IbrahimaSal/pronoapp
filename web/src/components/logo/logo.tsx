'use client';

import Image from 'next/image';
import { useState } from 'react';
import styles from './logo.module.css';

// Écusson, drapeau ou logo de compétition. Sources externes variées : servies telles quelles, sans optimiseur.
// Image absente ou en erreur : initiales du nom.
export function Logo({ src, name, size }: { src: string | null | undefined; name: string; size: number }) {
  const [failed, setFailed] = useState(false);
  const box = { width: `${size / 16}rem`, height: `${size / 16}rem` };

  if (!src || failed) {
    const initials = name
      .split(/\s+/)
      .slice(0, 2)
      .map((word) => word[0]?.toUpperCase() ?? '')
      .join('');
    return (
      <span className={styles.fallback} style={{ ...box, fontSize: `${(size * 0.36) / 16}rem` }} aria-hidden="true">
        {initials}
      </span>
    );
  }

  // Drapeaux de sélections (flagcdn, 3:2) remplissent la boîte ; un écusson est affiché en entier.
  const isFlag = src.includes('flagcdn.com');
  return (
    <Image
      src={src}
      alt=""
      width={size}
      height={size}
      unoptimized
      className={isFlag ? styles.flag : styles.crest}
      style={box}
      onError={() => setFailed(true)}
    />
  );
}
