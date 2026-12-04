// Envoi automatique d'un prono rapide quand le focus quitte la carte (InlineQuickForm du mobile) : score complet,
// différent du dernier score enregistré, carte ni occupée ni fermée.
export function shouldAutoSubmit({
  home,
  away,
  saved,
  locked,
}: {
  home: string;
  away: string;
  saved: { home: string; away: string };
  locked: boolean;
}): boolean {
  if (locked || home === '' || away === '') return false;
  return home !== saved.home || away !== saved.away;
}
