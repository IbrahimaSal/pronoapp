import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
import { InsightType, Reliability } from '@prisma/client';

export class CreateInsightDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  eventId?: string;

  @ApiProperty({ example: 'football' })
  @IsString()
  @IsNotEmpty()
  sportSlug: string;

  @ApiProperty({ enum: InsightType })
  @IsEnum(InsightType)
  type: InsightType;

  @ApiProperty({ example: 'Key player injury' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  title: string;

  @ApiProperty({ example: 'Star striker out for 3 weeks' })
  @IsString()
  @IsNotEmpty()
  content: string;

  @ApiPropertyOptional({ example: 'L\'Equipe' })
  @IsOptional()
  @IsString()
  source?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  sourceUrl?: string;

  @ApiPropertyOptional({ enum: Reliability })
  @IsOptional()
  @IsEnum(Reliability)
  reliability?: Reliability;
}
