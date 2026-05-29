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

  @ApiPropertyOptional({ description: 'Home win odds at submission time', example: 2.1 })
  @IsNumber()
  @IsPositive()
  @IsOptional()
  oddsHome?: number;

  @ApiPropertyOptional({ description: 'Draw odds at submission time', example: 3.4 })
  @IsNumber()
  @IsPositive()
  @IsOptional()
  oddsDraw?: number;

  @ApiPropertyOptional({ description: 'Away win odds at submission time', example: 3.2 })
  @IsNumber()
  @IsPositive()
  @IsOptional()
  oddsAway?: number;
}
