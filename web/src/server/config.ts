import 'server-only';

// Lu à l'exécution (jamais de variable publique) : la même image sert en local et en production.
export function serverConfig() {
  return {
    apiUrl: process.env.API_INTERNAL_URL ?? 'http://localhost:3000/api',
    redis: {
      host: process.env.REDIS_HOST ?? 'localhost',
      port: Number(process.env.REDIS_PORT ?? 6379),
      password: process.env.REDIS_PASSWORD,
    },
    // Client OAuth web du projet Google 860088209326 : identifiant public, transmis au navigateur.
    googleClientId: process.env.GOOGLE_CLIENT_ID ?? '',
  };
}
