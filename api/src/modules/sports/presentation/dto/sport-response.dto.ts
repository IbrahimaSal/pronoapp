import { ApiProperty } from '@nestjs/swagger';

export class SportResponseDto {
  @ApiProperty({ example: 'uuid' })
  id: string;

  @ApiProperty({ example: 'Football' })
  name: string;

  @ApiProperty({ example: 'football' })
  slug: string;

  @ApiProperty({ example: '⚽', nullable: true })
  icon: string | null;

  @ApiProperty()
  createdAt: Date;
}
