import Link from 'next/link';
import { PARIS_TZ } from '../../lib/time-zone';
import { ScrollStrip } from '../scroll-strip/scroll-strip';
import styles from './day-strip.module.css';

const dayFormat = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('fr-FR', { ...options, timeZone: PARIS_TZ });
const WEEKDAY = dayFormat({ weekday: 'short' });
const DAY = dayFormat({ day: 'numeric' });
const MONTH = dayFormat({ month: 'short' });

// Onglet d'un jour : jour de la semaine, numéro et mois, lus à midi UTC pour rester sur le bon jour à Paris.
function dayLabel(key: string) {
  const date = new Date(`${key}T12:00:00Z`);
  const format = (formatter: Intl.DateTimeFormat) => formatter.format(date).replace('.', '');
  return { weekday: format(WEEKDAY), day: format(DAY), month: format(MONTH) };
}

// Sélecteur de jours de match (compétition, journée de ligue) : un lien par jour, `?jour=` dans l'adresse.
export function DayStrip({
  label,
  basePath,
  days,
  selectedKey,
}: {
  label: string;
  basePath: string;
  days: { key: string; count: number; hasLive: boolean }[];
  selectedKey: string | null;
}) {
  return (
    <ScrollStrip label={label} className={styles.days}>
      <ul className={styles.dayList}>
        {days.map((day) => {
          const text = dayLabel(day.key);
          return (
            <li key={day.key}>
              <Link
                href={`${basePath}?jour=${day.key}`}
                className={styles.day}
                aria-current={day.key === selectedKey ? 'date' : undefined}
                scroll={false}
                replace
              >
                <span className={styles.dayWeekday}>{text.weekday}</span>
                <span className={styles.dayNumber}>{text.day}</span>
                <span className={styles.dayMonth}>{text.month}</span>
                <span className={`${styles.dayCount} ${day.hasLive ? styles.dayCountLive : ''}`}>{day.count}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </ScrollStrip>
  );
}
