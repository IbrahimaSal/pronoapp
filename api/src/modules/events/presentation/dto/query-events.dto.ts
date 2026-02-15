import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, IsUUID } from 'class-validator';
import { EventStatus } from '@prisma/client';

export class QueryEventsDto {
  @ApiPropertyOptional({ description: 'Filter by season ID' })
  @IsOptional()
  @IsUUID()
  seasonId?: string;

  @ApiPropertyOptional({ enum: EventStatus })
  @IsOptional()
  @IsEnum(EventStatus)
  status?: EventStatus;

  @ApiPropertyOptional({ description: 'Filter by sport slug (e.g. football, basketball)' })
  @IsOptional()
  @IsString()
  sportSlug?: string;
}
