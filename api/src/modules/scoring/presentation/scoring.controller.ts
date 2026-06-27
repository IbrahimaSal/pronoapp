import { Controller, Get, Inject, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiQuery, ApiResponse } from '@nestjs/swagger';
import { Public } from '../../../common/decorators/public.decorator';
import { SCORING_RULE_REPOSITORY, ScoringRuleRepositoryContract } from '../domain/contracts/scoring-rule.repository.contract';
import { ScoringService } from '../application/scoring.service';

@ApiTags('Scoring')
@Controller('scoring')
export class ScoringController {
  constructor(
    @Inject(SCORING_RULE_REPOSITORY)
    private readonly ruleRepo: ScoringRuleRepositoryContract,
    private readonly scoringService: ScoringService,
  ) {}

  @Public()
  @Get('rules')
  @ApiOperation({ summary: 'List active scoring rules grouped by category' })
  @ApiQuery({ name: 'sport', required: false, description: 'Filter by sport slug (football, basketball, tennis)' })
  @ApiResponse({ status: 200 })
  async getRules(@Query('sport') sport?: string) {
    const grouped = await this.ruleRepo.findBySport(sport);
    return Object.entries(grouped).map(([category, rules]) => ({
      category,
      rules: rules.map((r) => r.toJSON()),
    }));
  }

  @Public()
  @Get('settings')
  @ApiOperation({ summary: 'List public global settings' })
  @ApiResponse({ status: 200 })
  async getSettings() {
    return this.scoringService.getPublicSettings();
  }
}
