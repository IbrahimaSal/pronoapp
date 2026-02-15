import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CompetitionType } from '@prisma/client';

export class CompetitionResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  sportId: string;

  @ApiProperty({ example: 'Premier League' })
  name: string;

  @ApiProperty({ example: 'premier-league' })
  slug: string;

  @ApiPropertyOptional({ example: 'England' })
  country: string | null;

  @ApiPropertyOptional()
  logoUrl: string | null;

  @ApiProperty({ enum: CompetitionType })
  type: CompetitionType;

  @ApiProperty()
  isActive: boolean;

  @ApiProperty()
  createdAt: Date;
}

export class SeasonResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  competitionId: string;

  @ApiProperty({ example: '2025-2026' })
  name: string;

  @ApiProperty()
  startDate: Date;

  @ApiProperty()
  endDate: Date;

  @ApiProperty()
  isActive: boolean;

  @ApiProperty()
  createdAt: Date;
}
