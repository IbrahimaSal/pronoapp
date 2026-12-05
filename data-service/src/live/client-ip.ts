// Adresse du joueur pour la limite de connexions du direct. En production, Caddy relaie toutes les connexions :
// l'adresse distante est la sienne (réseau Docker) et la vraie est dans X-Forwarded-For. On ne croit cet en-tête
// que s'il vient d'un proxy du réseau privé ou local, sinon n'importe qui contournerait la limite en l'inventant.
const PRIVATE = [/^10\./, /^172\.(1[6-9]|2\d|3[01])\./, /^192\.168\./, /^127\./];

function isTrustedProxy(address: string): boolean {
  const ip = address.startsWith('::ffff:') ? address.slice(7) : address;
  return ip === '::1' || PRIVATE.some((range) => range.test(ip));
}

export function clientIp(handshake: { address: string; headers: Record<string, string | string[] | undefined> }): string {
  const raw = handshake.headers['x-forwarded-for'];
  const forwarded = (Array.isArray(raw) ? raw[0] : raw)?.split(',')[0]?.trim();
  return forwarded && isTrustedProxy(handshake.address) ? forwarded : handshake.address;
}
