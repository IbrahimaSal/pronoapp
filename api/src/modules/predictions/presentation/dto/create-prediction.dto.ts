import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsObject, IsOptional, IsUUID } from 'class-validator';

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
}
