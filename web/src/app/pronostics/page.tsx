import type { Metadata } from 'next';
import Link from 'next/link';
import { formatMatchDate } from '@matchflair/format';
import { translateCompetition, translateCountry } from '@matchflair/i18n';
import { webTexts } from '@matchflair/i18n/web';
import type { BreakdownEntry, PredictionListItem } from '@matchflair/shared-types/prediction.types';
import { AppShell } from '../../components/app-shell/app-shell';
import { formulaParts, groupBreakdown, predictionBadge, STATUS_KEYS, statusFilter } from '../../lib/predictions/breakdown';
import { PARIS_TZ } from '../../lib/time-zone';
import { callApi } from '../../server/session/session';
import styles from './pronostics.module.css';

const texts = webTexts.mesPronos;
const PATH = '/pronostics';
const MAX_PAGES = 10;

export const metadata: Metadata = {
  title: texts.titre,
};

type Props = { searchParams: Promise<{ [key: string]: string | string[] | undefined }> };
type Page = { items: PredictionListItem[]; total: number; page: number; pageSize: number };

function predictionText(item: PredictionListItem): string {
  const p = item.predictionData;
  if (item.fixture.sportSlug === 'tennis') {
    return texts.vainqueur(translateCountry(p.winner === 'home' ? item.fixture.homeTeam : item.fixture.awayTeam));
  }
  return p.homeScore != null && p.awayScore != null ? `${p.homeScore} – ${p.awayScore}` : '—';
}

function Rules({ entries }: { entries: BreakdownEntry[] }) {
  return (
    <ul className={styles.rules}>
      {entries.map((e) => (
        <li key={e.ruleKey} className={`${styles.rule} ${e.satisfied ? styles.ruleOk : ''}`}>
          <span>
            {e.label}
            <span className="visually-hidden"> ({e.satisfied ? webTexts.detailMatch.regleObtenue : webTexts.detailMatch.regleManquee})</span>
          </span>
          <span className={styles.rulePoints}>{e.points}</span>
        </li>
      ))}
    </ul>
  );
}

// Mes pronostics (MyPredictionsScreen) avec le détail des points dépliable (ScoringBreakdownScreen) : l'API n'a pas
// de lecture d'un pronostic par identifiant, le détail vient de l'élément de la liste comme sur mobile.
export default async function MyPredictionsPage({ searchParams }: Props) {
  const query = await searchParams;
  const status = typeof query.filtre === 'string' && STATUS_KEYS.includes(query.filtre as never) ? query.filtre : 'tous';
  const pages = Math.min(Math.max(Number(query.pages) || 1, 1), MAX_PAGES);
  const filter = statusFilter(status);
  const statusQuery = filter.api ? `&status=${filter.api}` : '';

  const results = await Promise.all(
    Array.from({ length: pages }, (_, i) => callApi<Page>(PATH, `/predictions/me?page=${i + 1}${statusQuery}`)),
  );
  const loaded = results.flatMap((r) => r.items);
  const items = filter.keep ? loaded.filter(filter.keep) : loaded;
  const total = results[0]?.total ?? 0;
  const hasMore = loaded.length < total && pages < MAX_PAGES;
  const href = (filtre: string, n = 1) => `${PATH}?filtre=${filtre}${n > 1 ? `&pages=${n}` : ''}`;

  return (
    <AppShell active="accueil">
      <Link href="/accueil" className="back-link">
        <span aria-hidden="true">‹</span> {webTexts.journee.retour}
      </Link>
      <h1 className={styles.title}>{texts.titre}</h1>
      <nav className={styles.filters} aria-label={texts.filtresLibelle}>
        {STATUS_KEYS.map((key) => (
          <Link key={key} href={href(key)} className={styles.filter} aria-current={key === status ? 'page' : undefined} scroll={false} replace>
            {texts.filtres[key]}
          </Link>
        ))}
      </nav>

      {items.length === 0 ? (
        <div className={styles.empty}>
          <h2 className={styles.emptyTitle}>{texts.videTitre}</h2>
          <p>{texts.videTexte}</p>
          <Link href="/competitions" className="btn-primary">
            {texts.videAction}
          </Link>
        </div>
      ) : (
        <ul className={styles.list}>
          {items.map((item) => {
            const badge = predictionBadge(item);
            const f = item.fixture;
            const hasScore = f.homeScore != null && f.awayScore != null;
            const groups = groupBreakdown(item.breakdown ?? []);
            const sections = [
              ['base', groups.base, `+${item.pointsBase} pts`],
              ['bonus', groups.bonus, `+${item.pointsBonusMatch} pts`],
              ['multiplier', groups.multiplier, `×${item.pointsMultiplier}`],
              ['penalty', groups.penalty, `−${item.pointsPenalty} pts`],
            ] as const;
            return (
              <li key={item.id} className={styles.card}>
                <div className={styles.meta}>
                  <span className={styles.competition}>{translateCompetition(f.competitionName)}</span>
                  <span>{formatMatchDate(f.scheduledAt, PARIS_TZ)}</span>
                </div>
                <div className={styles.teams}>
                  <span className={styles.team}>{translateCountry(f.homeTeam)}</span>
                  <span className={hasScore ? styles.score : styles.vs}>{hasScore ? `${f.homeScore} – ${f.awayScore}` : texts.contre}</span>
                  <span className={`${styles.team} ${styles.teamAway}`}>{translateCountry(f.awayTeam)}</span>
                </div>
                <div className={styles.footer}>
                  <span>
                    {texts.monProno} <strong>{predictionText(item)}</strong>
                  </span>
                  <span className={`${styles.badge} ${styles[`badge_${badge.tone}`]}`}>
                    {badge.tone === 'pending' ? texts.attente : badge.points > 0 ? texts.gagne(badge.points) : texts.zero}
                  </span>
                </div>
                <details className={styles.details}>
                  <summary className={styles.summary}>{texts.detail}</summary>
                  <div className={styles.detailBody}>
                    <p className={styles.total}>
                      {texts.total} <strong>{item.pointsEarned ?? 0} pts</strong>
                    </p>
                    {item.breakdown && item.breakdown.length > 0 ? (
                      <>
                        {sections.map(([key, entries, sub]) =>
                          entries.length > 0 ? (
                            <section key={key} className={styles.section}>
                              <h3 className={styles.sectionTitle}>
                                {texts.sections[key]} <span className={styles.muted}>{sub}</span>
                              </h3>
                              <Rules entries={entries} />
                            </section>
                          ) : null,
                        )}
                        <p className={styles.formula}>
                          <span className={styles.muted}>{texts.calcul} </span>
                          {formulaParts(item)}
                        </p>
                      </>
                    ) : (
                      <p className={styles.muted}>{texts.sansDetail}</p>
                    )}
                  </div>
                </details>
              </li>
            );
          })}
        </ul>
      )}
      {hasMore ? (
        <Link href={href(status, pages + 1)} className={`btn-secondary ${styles.more}`} scroll={false}>
          {texts.voirPlus}
        </Link>
      ) : null}
    </AppShell>
  );
}
