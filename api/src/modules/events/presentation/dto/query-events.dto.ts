import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, IsUUID } from 'class-validator';
import { FixtureStatus } from '@prisma/client';

export class QueryEventsDto {
  @ApiPropertyOptional({ description: 'Filter by season ID' })
  @IsOptional()
  @IsUUID()
  seasonId?: string;

  @ApiPropertyOptional({ enum: FixtureStatus })
  @IsOptional()
  @IsEnum(FixtureStatus)
  status?: FixtureStatus;

  @ApiPropertyOptional({ description: 'Filter by sport slug (e.g. football, basketball)' })
  @IsOptional()
  @IsString()
  sportSlug?: string;
}
