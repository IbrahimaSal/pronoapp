import { Injectable } from '@nestjs/common';
import { IncidentTranslator } from '../domain/ports/incident-translator';
import { FootballTranslator } from './football/football.translator';
import { BasketballTranslator } from './basketball/basketball.translator';
import { TennisTranslator } from './tennis/tennis.translator';
import { RugbyTranslator } from './rugby/rugby.translator';

@Injectable()
export class TranslatorRegistry {
  private readonly registry: Map<string, IncidentTranslator>;

  constructor(
    football: FootballTranslator,
    basketball: BasketballTranslator,
    tennis: TennisTranslator,
    rugby: RugbyTranslator,
  ) {
    this.registry = new Map<string, IncidentTranslator>([
      ['football', football],
      ['basketball', basketball],
      ['tennis', tennis],
      ['rugby', rugby],
    ]);
  }

  getTranslator(sport: string): IncidentTranslator | null {
    return this.registry.get(sport) ?? null;
  }
}
