import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { translateCompetition } from '@matchflair/i18n';
import { webTexts } from '@matchflair/i18n/web';
import { AppShell } from '../../../components/app-shell/app-shell';
import { Logo } from '../../../components/logo/logo';
import { ScrollStrip } from '../../../components/scroll-strip/scroll-strip';
import { MatchCard } from '../../../components/match-card/match-card';
import { competitionStatus } from '../../../lib/matches/competition-status';
import { groupMatchesByDay, isDayKey, pickDefaultDay } from '../../../lib/matches/match-days';
import { PARIS_TZ } from '../../../lib/time-zone';
import {
  getCompetitionMatches,
  getFootballCompetitions,
  getMyPredictionStatuses,
  isUuid,
} from '../../../server/matches/matches';
import styles from '../competitions.module.css';

const texts = webTexts.competitions;

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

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

async function findCompetition(returnPath: string, id: string) {
  const competitions = await getFootballCompetitions(returnPath);
  return competitions.find((c) => c.id === id) ?? null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const competition = isUuid(id) ? await findCompetition(`/competitions/${id}`, id) : null;
  return { title: competition ? translateCompetition(competition.name) : texts.titre };
}

export default async function CompetitionPage({ params, searchParams }: Props) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const path = `/competitions/${id}`;

  const { jour } = await searchParams;
  const now = new Date();

  // Les pronos du jour affiché dépendent des matchs seulement : ils n'attendent pas la liste des compétitions.
  const loadDay = async () => {
    const matches = await getCompetitionMatches(path, id);
    const days = groupMatchesByDay(matches);
    const selectedKey = isDayKey(jour) && days.some((d) => d.key === jour) ? jour : pickDefaultDay(days, now);
    const selected = days.find((d) => d.key === selectedKey);
    const predictions = selected ? await getMyPredictionStatuses(path, selected.matches.map((m) => m.id)) : {};
    return { matches, days, selectedKey, selected, predictions };
  };
  const [competition, { matches, days, selectedKey, selected, predictions }] = await Promise.all([
    findCompetition(path, id),
    loadDay(),
  ]);
  if (!competition) notFound();

  const name = translateCompetition(competition.name);
  const liveCount = matches.filter((m) => m.status === 'LIVE').length;
  // Comme le mobile : un match en direct fait passer la compétition en cours, badge rouge.
  const status = liveCount > 0 ? 'enCours' : competitionStatus(competition);
  const badgeTone = liveCount > 0 ? 'live' : status;
  const total = competition.finishedCount + competition.scheduledCount + liveCount;

  return (
    <AppShell active="competitions">
      <Link href="/competitions" className="back-link">
        <span aria-hidden="true">‹</span> {texts.titre}
      </Link>
      <header className={styles.header}>
        <Logo src={competition.logoUrl} name={name} size={40} />
        <div className={styles.headerText}>
          <h1 className={styles.title}>{name}</h1>
          <p className={styles.muted}>{texts.compteurs(total, competition.finishedCount, competition.scheduledCount)}</p>
        </div>
        <span className={`${styles.badge} ${styles[`badge_${badgeTone}`]}`}>
          {texts.statut[status]}
        </span>
      </header>

      {days.length === 0 ? (
        <p className={styles.empty}>{texts.aucunMatch}</p>
      ) : (
        <>
          <ScrollStrip label={texts.jours} className={styles.days}>
            <ul className={styles.dayList}>
              {days.map((day) => {
                const label = dayLabel(day.key);
                const current = day.key === selectedKey;
                return (
                  <li key={day.key}>
                    <Link
                      href={`${path}?jour=${day.key}`}
                      className={styles.day}
                      aria-current={current ? 'date' : undefined}
                      scroll={false}
                      replace
                    >
                      <span className={styles.dayWeekday}>{label.weekday}</span>
                      <span className={styles.dayNumber}>{label.day}</span>
                      <span className={styles.dayMonth}>{label.month}</span>
                      <span className={`${styles.dayCount} ${day.hasLive ? styles.dayCountLive : ''}`}>
                        {day.matches.length}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </ScrollStrip>

          <h2 className="visually-hidden">{texts.matchsDuJour}</h2>
          <ul className={styles.matches}>
            {selected?.matches.map((match) => (
              <li key={match.id}>
                <MatchCard
                  match={match}
                  prediction={predictions[match.id]}
                  now={now}
                  returnPath={`${path}?jour=${selectedKey}`}
                />
              </li>
            ))}
          </ul>
        </>
      )}
    </AppShell>
  );
}
