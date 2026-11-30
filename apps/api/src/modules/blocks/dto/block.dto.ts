import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { BlockEntityType } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Min,
  ValidateNested,
} from 'class-validator';

export class BlockInputDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  id?: string;

  @ApiProperty({ example: 'hero' })
  @IsString()
  type!: string;

  @ApiProperty({ type: Object })
  @IsObject()
  data!: Record<string, unknown>;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isVisible?: boolean;
}

export class ReplaceBlocksDto {
  @ApiProperty({ type: [BlockInputDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => BlockInputDto)
  blocks!: BlockInputDto[];
}

export class ReorderBlocksDto {
  @ApiProperty({ type: [String] })
  @IsArray()
  @IsUUID('4', { each: true })
  ids!: string[];
}

export class CreateBlockDto {
  @ApiProperty({ enum: BlockEntityType })
  @IsEnum(BlockEntityType)
  entityType!: BlockEntityType;

  @ApiProperty()
  @IsUUID()
  entityId!: string;

  @ApiProperty()
  @IsString()
  type!: string;

  @ApiProperty({ type: Object })
  @IsObject()
  data!: Record<string, unknown>;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isVisible?: boolean;
}

export class UpdateBlockDto extends PartialType(CreateBlockDto) {}
