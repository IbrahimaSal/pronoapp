import { Controller, Get, Param, Query, Inject } from '@nestjs/common';
import { Redis } from 'ioredis';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { FootballDataService } from './football-data.service';
import { REDIS_CLIENT } from '../../core/redis/redis.provider';

const STANDINGS_CACHE_TTL = 300;  // 5 min
const SCORERS_CACHE_TTL   = 900;  // 15 min

@ApiTags('standings')
@Controller()
export class StandingsController {
  constructor(
    private readonly fd: FootballDataService,
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
  ) {}

  @Get('standings/:code')
  @ApiOperation({ summary: 'Get TOTAL standings for a competition (cache 5 min)' })
  async getStandings(@Param('code') code: string) {
    const cacheKey = `api:standings:${code}`;
    const cached = await this.redis.get(cacheKey);
    if (cached) return JSON.parse(cached);

    const data = await this.fd.getStandings(code);
    const total = data.standings.filter((s) => s.type === 'TOTAL');
    const result = { competition: data.competition, season: data.season, standings: total };

    await this.redis.setex(cacheKey, STANDINGS_CACHE_TTL, JSON.stringify(result));
    return result;
  }

  @Get('scorers/:code')
  @ApiOperation({ summary: 'Get top scorers for a competition (cache 15 min)' })
  async getScorers(@Param('code') code: string, @Query('limit') limit?: string) {
    const parsed = parseInt(limit ?? '10', 10);
    const n = Number.isFinite(parsed) && parsed > 0 ? parsed : 10;
    const cacheKey = `api:scorers:${code}:${n}`;
    const cached = await this.redis.get(cacheKey);
    if (cached) return JSON.parse(cached);

    const data = await this.fd.getScorers(code, n);
    const result = { competition: data.competition, season: data.season, scorers: data.scorers };

    await this.redis.setex(cacheKey, SCORERS_CACHE_TTL, JSON.stringify(result));
    return result;
  }
}
