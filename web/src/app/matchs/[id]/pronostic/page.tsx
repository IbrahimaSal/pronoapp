import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { formatKickoffDateTime } from '@matchflair/format';
import { translateCountry } from '@matchflair/i18n';
import { webTexts } from '@matchflair/i18n/web';
import { AppShell } from '../../../../components/app-shell/app-shell';
import { getMatch, getMaxBasePoints, getMyPrediction, isUuid } from '../../../../server/matches/matches';
import { predictedScore } from '../../../../lib/matches/predicted-score';
import { PARIS_TZ } from '../../../../lib/time-zone';
import { PredictionForm } from './prediction-form';
import styles from './pronostic.module.css';

const texts = webTexts.pronostic;

export const metadata: Metadata = {
  title: texts.titre.nouveau,
};

export default async function PronosticPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const path = `/matchs/${id}/pronostic`;

  const [match, prediction, maxBasePoints] = await Promise.all([
    getMatch(path, id),
    getMyPrediction(path, id),
    getMaxBasePoints(path),
  ]);
  if (!match) notFound();

  const home = translateCountry(match.homeCompetitor.name);
  const away = translateCountry(match.awayCompetitor.name);
  const score = predictedScore(prediction?.prediction);
  const now = new Date();
  const closed = match.status !== 'SCHEDULED' || Date.parse(match.startsAt) <= now.getTime();

  return (
    <AppShell active="competitions">
      <Link href={`/matchs/${id}`} className="back-link">
        <span aria-hidden="true">‹</span> {webTexts.detailMatch.titre(home, away)}
      </Link>
      {closed ? (
        <>
          <h1 className={styles.title}>{texts.titre.ferme}</h1>
          <div className={styles.result}>
            <p className={styles.secondary}>{texts.commenceLe(formatKickoffDateTime(match.startsAt, PARIS_TZ))}</p>
            <div className={`${styles.recap} ${styles.recapMuted}`}>
              {score ? (
                <>
                  <p className={styles.recapLabel}>{texts.votrePronostic}</p>
                  <p className={styles.recapScore}>{texts.score(score.homeScore, score.awayScore)}</p>
                </>
              ) : (
                <p className={styles.secondary}>{texts.aucunPronostic}</p>
              )}
            </div>
            <div className={styles.actions}>
              <Link href={`/matchs/${id}`} className="btn-primary">
                {texts.retour}
              </Link>
            </div>
          </div>
        </>
      ) : (
        <PredictionForm
          matchId={id}
          title={score ? texts.titre.modification : texts.titre.nouveau}
          home={home}
          away={away}
          startsAt={match.startsAt}
          initialHome={score ? String(score.homeScore) : ''}
          initialAway={score ? String(score.awayScore) : ''}
          maxBasePoints={maxBasePoints}
        />
      )}
    </AppShell>
  );
}
