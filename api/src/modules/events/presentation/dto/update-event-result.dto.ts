import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsObject } from 'class-validator';

export class UpdateEventResultDto {
  @ApiProperty({
    description: 'Sport-specific result JSON',
    example: { homeScore: 2, awayScore: 1 },
  })
  @IsObject()
  @IsNotEmpty()
  result: Record<string, any>;
}
