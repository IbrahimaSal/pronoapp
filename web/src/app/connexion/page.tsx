import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { webTexts } from '@matchflair/i18n/web';
import { safeReturnPath } from '../../server/auth/return-path';
import { serverConfig } from '../../server/config';
import { ServiceUnavailableError } from '../../server/session/errors';
import { readSession } from '../../server/session/session';
import { ConnexionForm } from './connexion-form';

export const metadata: Metadata = {
  title: webTexts.connexion.titrePage,
};

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

async function isConnected(): Promise<boolean> {
  try {
    return (await readSession()).kind === 'active';
  } catch (error) {
    // Redis arrêté : le formulaire reste affiché, la connexion dira que le service ne répond pas.
    if (error instanceof ServiceUnavailableError) return false;
    throw error;
  }
}

export default async function ConnexionPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const retour = safeReturnPath(first(params.retour));
  if (await isConnected()) redirect(retour);

  return (
    <ConnexionForm retour={retour} expiree={first(params.expiree) === '1'} googleClientId={serverConfig().googleClientId} />
  );
}
