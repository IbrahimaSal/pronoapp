import { webTexts } from '@matchflair/i18n/web';
import styles from './ranking-list.module.css';

const texts = webTexts.ligues;
// Comme le mobile : or, argent, bronze pour le podium.
const PODIUM = ['gold', 'silver', 'bronze'] as const;

export interface RankingRow {
  id: string;
  rank: number;
  name: string;
  points: number;
  isMe: boolean;
}

// Classement d'une ligue ou d'une compétition : rang, initiale, pseudo, points ; ma ligne mise en évidence.
export function RankingList({ rows }: { rows: RankingRow[] }) {
  return (
    <ol className={styles.ranking}>
      {rows.map((row, index) => (
        <li key={row.id} className={`${styles.row} ${row.isMe ? styles.me : ''}`}>
          <span className={`${styles.rank} ${index < PODIUM.length ? styles[PODIUM[index]] : ''}`}>
            {texts.rang(row.rank)}
          </span>
          <span className={styles.avatar} aria-hidden="true">
            {row.name.charAt(0).toUpperCase()}
          </span>
          <span className={styles.player}>
            {row.name}
            {row.isMe ? <span className="visually-hidden"> ({webTexts.classement.vous})</span> : null}
          </span>
          <span className={styles.points}>{texts.points(row.points)}</span>
        </li>
      ))}
    </ol>
  );
}
