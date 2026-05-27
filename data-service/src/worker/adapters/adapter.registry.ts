import { Injectable } from '@nestjs/common';
import { SportType } from '@prisma/client-ds';
import { FootballAdapter } from './football.adapter';
import { BasketballAdapter } from './basketball.adapter';
import { TennisAdapter } from './tennis.adapter';
import { ISportAdapter } from './adapter.interface';

@Injectable()
export class AdapterRegistry {
  private readonly map: Map<SportType, ISportAdapter>;

  constructor(
    private readonly football: FootballAdapter,
    private readonly basketball: BasketballAdapter,
    private readonly tennis: TennisAdapter,
  ) {
    this.map = new Map<SportType, ISportAdapter>([
      ['FOOTBALL', football],
      ['BASKETBALL', basketball],
      ['TENNIS', tennis],
    ]);
  }

  get(sport: SportType): ISportAdapter {
    const adapter = this.map.get(sport);
    if (!adapter) throw new Error(`No adapter for sport: ${sport}`);
    return adapter;
  }
}
