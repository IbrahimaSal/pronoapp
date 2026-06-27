import React from 'react';
import type { SvgProps } from 'react-native-svg';

import UefaChampionsLeague from './uefa-champions-league.svg';
import Eredivisie          from './eredivisie.svg';
import FifaWorldCup        from './fifa-world-cup.svg';
import PremierLeague       from './premier-league.svg';
import Euro                from './euro.svg';

/**
 * Registry des logos compétitions custom (override des emblems remote).
 * Clé = `external_id` football-data.org (code court officiel).
 *
 * Pour ajouter un logo :
 *  1. Déposer le SVG dans `mobile/src/assets/competitions/<slug>.svg`
 *  2. L'importer ci-dessus
 *  3. L'ajouter dans la table COMPETITION_LOGOS
 */
export const COMPETITION_LOGOS: Record<string, React.FC<SvgProps>> = {
  CL:  UefaChampionsLeague,
  DED: Eredivisie,
  WC:  FifaWorldCup,
  PL:  PremierLeague,
  EC:  Euro,
};

export function getCompetitionLogo(externalId?: string | null): React.FC<SvgProps> | null {
  if (!externalId) return null;
  return COMPETITION_LOGOS[externalId] ?? null;
}
