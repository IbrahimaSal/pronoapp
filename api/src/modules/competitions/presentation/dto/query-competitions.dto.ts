import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsUUID } from 'class-validator';
import { CompetitionType } from '@prisma/client';

export class QueryCompetitionsDto {
  @ApiPropertyOptional({ description: 'Filter by sport ID' })
  @IsOptional()
  @IsUUID()
  sportId?: string;

  @ApiPropertyOptional({ enum: CompetitionType })
  @IsOptional()
  @IsEnum(CompetitionType)
  type?: CompetitionType;
}
