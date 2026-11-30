import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Allow, IsObject, IsOptional, IsString } from 'class-validator';

export class UpsertSettingDto {
  @ApiProperty({ description: 'JSON value' })
  @Allow()
  value!: unknown;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  group?: string;
}

export class UpsertGroupDto {
  @ApiProperty({
    type: Object,
    description: 'Map of setting key -> value (keys may be relative or full)',
  })
  @IsObject()
  values!: Record<string, unknown>;
}
