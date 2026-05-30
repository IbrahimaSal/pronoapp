import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsBoolean, IsEnum, IsInt, IsNotEmpty, IsOptional, IsString, IsUUID, MaxLength, Min, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { LeagueType } from '@prisma/client';

export class CreateLeagueDto {
  @ApiProperty({ example: 'The Predictors' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name: string;

  @ApiPropertyOptional({ example: 'Our prediction league' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @ApiPropertyOptional({ enum: LeagueType, default: 'PRIVATE' })
  @IsOptional()
  @IsEnum(LeagueType)
  type?: LeagueType;

  @ApiPropertyOptional({ example: 20 })
  @IsOptional()
  @IsInt()
  @Min(2)
  maxMembers?: number;

  @ApiPropertyOptional({ example: ['uuid-1', 'uuid-2'], description: 'Season IDs to link to this league' })
  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  seasonIds?: string[];

  @ApiPropertyOptional({ example: 'COMPETITIF', description: 'Scoring preset identifier' })
  @IsOptional()
  @IsString()
  scoringPreset?: string;

  @ApiPropertyOptional({ type: [LeagueRuleOverrideDto], description: 'Initial rule overrides applied at creation' })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => LeagueRuleOverrideDto)
  rules?: LeagueRuleOverrideDto[];
}

export class UpdateSeasonsDto {
  @ApiProperty({ example: ['uuid-1', 'uuid-2'], description: 'Season IDs to link to this league' })
  @IsArray()
  @IsUUID('4', { each: true })
  seasonIds: string[];
}

export class JoinLeagueDto {
  @ApiProperty({ example: 'A1B2C3D4' })
  @IsString()
  @IsNotEmpty()
  inviteCode: string;
}

export class LeagueRuleOverrideDto {
  @ApiProperty()
  @IsUUID()
  ruleId: string;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsInt()
  points?: number | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean | null;
}

export class UpdateLeagueRulesDto {
  @ApiProperty({ type: [LeagueRuleOverrideDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => LeagueRuleOverrideDto)
  rules: LeagueRuleOverrideDto[];
}
