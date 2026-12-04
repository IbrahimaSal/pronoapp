// Sans timeZone, le fuseau du runtime s'applique (appareil sur mobile). Le web passe 'Europe/Paris'
// pour que le rendu serveur (UTC) et le navigateur affichent la même heure.

export const formatMatchDate = (iso: string, timeZone?: string): string =>
  new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone });

export const formatShortDate = (iso: string, timeZone?: string): string =>
  new Date(iso).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone });

export const formatKickoffTime = (iso: string, timeZone?: string): string =>
  new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone });
