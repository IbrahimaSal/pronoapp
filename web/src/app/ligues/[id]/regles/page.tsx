import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { webTexts } from '@matchflair/i18n/web';
import type { User } from '@matchflair/shared-types/auth.types';
import { AppShell } from '../../../../components/app-shell/app-shell';
import { getLeague, getLeagueRules } from '../../../../server/leagues/leagues';
import { isUuid } from '../../../../server/matches/matches';
import { callApi } from '../../../../server/session/session';
import { RulesEditor } from './rules-editor';
import styles from './regles.module.css';

const texts = webTexts.regles;
const CATEGORIES = ['BASE', 'BONUS_MATCH', 'MULTIPLIER', 'PENALTY'] as const;

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const league = isUuid(id) ? await getLeague(`/ligues/${id}/regles`, id) : null;
  return { title: league ? `${texts.titre} · ${league.name}` : texts.titre };
}

// Règles de scoring d'une ligue (LeagueRulesScreen) : onglet de catégorie et mode édition passent par l'adresse.
export default async function LeagueRulesPage({ params, searchParams }: Props) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const path = `/ligues/${id}/regles`;
  const query = await searchParams;
  const category = CATEGORIES.find((c) => c === query.categorie) ?? 'BASE';

  const [league, rules, user] = await Promise.all([getLeague(path, id), getLeagueRules(path, id), callApi<User>(path, '/auth/me')]);
  if (!league || !rules) notFound();

  // Le créateur est l'administrateur de sa ligue (rôle ADMIN posé à la création) ; l'API revérifie le rôle.
  const isCreator = league.creatorId === user.id;
  const editing = isCreator && query.modifier === '1';
  const preset = typeof league.settings?.scoringPreset === 'string' ? texts.presets[league.settings.scoringPreset] : null;
  const tabRules = rules.filter((r) => r.category === category);
  const bySport = new Map<string, typeof tabRules>();
  for (const rule of tabRules) {
    const sport = rule.sportSlug ?? 'global';
    bySport.set(sport, [...(bySport.get(sport) ?? []), rule]);
  }

  return (
    <AppShell active="accueil">
      <Link href={`/ligues/${id}/classement`} className="back-link">
        <span aria-hidden="true">‹</span> {league.name}
      </Link>
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>{texts.titre}</h1>
          <p className={styles.muted}>{league.name}</p>
        </div>
        {isCreator && !editing ? (
          <Link href={`${path}?categorie=${category}&modifier=1`} className="btn-secondary">
            {texts.modifier}
          </Link>
        ) : null}
      </header>
      {preset ? <p className={styles.preset}>{texts.preset(preset)}</p> : null}

      <nav className={styles.tabs} aria-label={texts.titre}>
        {CATEGORIES.map((c) => (
          <Link
            key={c}
            href={`${path}?categorie=${c}${editing ? '&modifier=1' : ''}`}
            className={styles.tab}
            aria-current={c === category ? 'page' : undefined}
            scroll={false}
            replace
          >
            {texts.categories[c]}
          </Link>
        ))}
      </nav>

      {tabRules.length === 0 ? (
        <p className={styles.empty}>{texts.vide}</p>
      ) : editing ? (
        <RulesEditor
          key={category}
          leagueId={id}
          category={category}
          cancelHref={`${path}?categorie=${category}`}
          rules={tabRules.map((r) => ({
            ruleId: r.ruleId,
            sport: r.sportSlug ?? 'global',
            label: r.label,
            minPoints: r.minPoints,
            maxPoints: r.maxPoints,
            effectivePoints: r.effectivePoints,
            effectiveIsActive: r.effectiveIsActive,
            isEnabledGlobally: r.isEnabledGlobally,
          }))}
        />
      ) : (
        [...bySport.entries()].map(([sport, sportRules]) => (
          <section key={sport} className={styles.sport}>
            <h2 className={styles.sportTitle}>{texts.sports[sport] ?? sport}</h2>
            <ul className={styles.list}>
              {sportRules.map((rule) => {
                const customised = rule.overridePoints !== null || rule.overrideIsActive !== null;
                return (
                  <li key={rule.ruleId} className={`${styles.card} ${rule.effectiveIsActive ? '' : styles.inactive}`}>
                    <span className={`${styles.state} ${rule.effectiveIsActive ? styles.on : styles.off}`}>
                      {rule.effectiveIsActive ? texts.active : texts.inactive}
                    </span>
                    <span className={styles.ruleText}>
                      <span className={styles.label}>
                        {rule.label}
                        {customised ? (
                          <>
                            {' '}
                            <span className={styles.custom}>{texts.personnalisee}</span>
                          </>
                        ) : null}
                      </span>
                      <span className={styles.muted}>{texts.defaut(rule.defaultPoints)}</span>
                      {rule.isEnabledGlobally ? null : <span className={styles.hint}>{texts.desactivee}</span>}
                    </span>
                    <span className={styles.points}>{texts.points(rule.effectivePoints)}</span>
                  </li>
                );
              })}
            </ul>
          </section>
        ))
      )}
    </AppShell>
  );
}
