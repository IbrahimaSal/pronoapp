import { webTexts } from '@matchflair/i18n/web';
import styles from './brand.module.css';

function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className={className}>
      <rect x="3" y="3" width="94" height="94" rx="22" fill="#0f1520" stroke="#00e5ff" strokeWidth="3" />
      <path
        fill="#00e5ff"
        d="M16,74 L16,40 L26,40 L35,56 L44,40 L54,40 L54,74 L45,74 L45,55 L37,69 L33,69 L25,55 L25,74 Z M61,40 L84,40 L84,48 L70,48 L70,54 L80,54 L80,62 L70,62 L70,74 L61,74 Z"
      />
      <path fill="#fbbf24" d="M79,9 L82.64,18.36 L92,22 L82.64,25.64 L79,35 L75.36,25.64 L66,22 L75.36,18.36 Z" />
    </svg>
  );
}

export function Brand({ size = 'lg' }: { size?: 'sm' | 'lg' }) {
  const { motMatch, motFlair } = webTexts.marque;
  return (
    <div className={`${styles.brand} ${styles[size]}`}>
      <LogoMark className={styles.mark} />
      <span className={styles.wordmark}>
        {motMatch} <span className={styles.accent}>{motFlair}</span>
      </span>
    </div>
  );
}
