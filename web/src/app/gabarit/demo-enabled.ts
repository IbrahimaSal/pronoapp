import 'server-only';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';

// Les pages de démonstration n'existent que si WEB_DEMO_GABARIT=1. La variable est lue à chaque requête : le
// compose de production ne la définit pas, donc ces adresses y répondent 404.
export async function requireDemo() {
  await connection();
  if (process.env.WEB_DEMO_GABARIT !== '1') {
    notFound();
  }
}

let demoRenders = 0;

// Vrai un rendu sur deux, en commençant par le premier : sert à montrer la page d'erreur puis « Réessayer ».
export function isFailingDemoRender() {
  demoRenders += 1;
  return demoRenders % 2 === 1;
}
