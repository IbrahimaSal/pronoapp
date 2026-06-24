import { Injectable } from '@nestjs/common';

export interface CompetitionPlayer {
  name: string;
  teamName: string;
  number: string | null;
  position: string | null;
}

@Injectable()
export class CompetitionPlayersService {
  async getPlayersForCompetition(_competitionId: string): Promise<CompetitionPlayer[]> {
    return [];
  }
}
