import { isUuid } from '../matches/matches';

export type CreatePreset = 'STANDARD' | 'COMPETITIF' | 'FUN';

export interface CreateLeagueInput {
  name: string;
  description: string | undefined;
  type: 'PRIVATE' | 'PUBLIC';
  maxMembers: number | undefined;
  competitionIds: string[];
  preset: CreatePreset;
}

// nom et membres : erreurs que le joueur peut corriger ; invalide : formulaire falsifié.
export type CreateLeagueError = 'nom' | 'membres' | 'invalide';

const PRESETS: CreatePreset[] = ['STANDARD', 'COMPETITIF', 'FUN'];
const MEMBERS = /^\d+$/;

const text = (value: FormDataEntryValue | null) => (typeof value === 'string' ? value.trim() : '');

// Compétitions cochées (champ `competition` répété) ; null si l'une n'est pas un identifiant.
export function parseCompetitionIds(form: FormData): string[] | null {
  const values = form.getAll('competition');
  if (!values.every((v) => typeof v === 'string' && isUuid(v))) return null;
  return [...new Set(values as string[])];
}

// Mêmes limites que CreateLeagueDto de l'API (nom 100, description 500, au moins 2 membres).
export function parseCreateLeague(
  form: FormData,
): { ok: true; value: CreateLeagueInput } | { ok: false; error: CreateLeagueError } {
  const name = text(form.get('nom'));
  if (name === '' || name.length > 100) return { ok: false, error: 'nom' };

  const description = text(form.get('description'));
  const type = text(form.get('type')) || 'PRIVATE';
  const preset = text(form.get('bareme')) || 'STANDARD';
  const competitionIds = parseCompetitionIds(form);
  if (
    description.length > 500 ||
    (type !== 'PRIVATE' && type !== 'PUBLIC') ||
    !PRESETS.includes(preset as CreatePreset) ||
    competitionIds === null
  ) {
    return { ok: false, error: 'invalide' };
  }

  const members = text(form.get('membres'));
  if (members !== '' && (!MEMBERS.test(members) || Number(members) < 2)) return { ok: false, error: 'membres' };

  return {
    ok: true,
    value: {
      name,
      description: description || undefined,
      type,
      maxMembers: members === '' ? undefined : Number(members),
      competitionIds,
      preset: preset as CreatePreset,
    },
  };
}
