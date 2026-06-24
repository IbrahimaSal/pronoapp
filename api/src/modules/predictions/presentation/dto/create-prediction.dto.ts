import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsNumber, IsObject, IsOptional, IsPositive, IsUUID } from 'class-validator';

export class CreatePredictionDto {
  @ApiProperty({ description: 'Fixture ID (ds_fixtures UUID)' })
  @IsUUID()
  @IsNotEmpty()
  fixtureId: string;

  @ApiPropertyOptional({ description: 'League ID (optional)' })
  @IsUUID()
  @IsOptional()
  leagueId?: string;

  @ApiProperty({
    description: 'Sport-specific prediction JSON',
    example: { homeScore: 2, awayScore: 1 },
  })
  @IsObject()
  @IsNotEmpty()
  prediction: Record<string, any>;

  // Accepted but ignored — odds are now read server-side from ds_fixtures
  @IsNumber() @IsPositive() @IsOptional() oddsHome?: number;
  @IsNumber() @IsPositive() @IsOptional() oddsDraw?: number;
  @IsNumber() @IsPositive() @IsOptional() oddsAway?: number;
}
