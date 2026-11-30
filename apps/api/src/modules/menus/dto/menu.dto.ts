import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { MenuItemType } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';

export class CreateMenuDto {
  @ApiProperty({ example: 'sidebar' })
  @IsString()
  @Matches(/^[a-z][a-z0-9_-]*$/)
  key!: string;

  @ApiProperty()
  @IsString()
  @MinLength(1)
  name!: string;
}

export class UpdateMenuDto extends PartialType(CreateMenuDto) {}

export class MenuItemInputDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  id?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  parentId?: string | null;

  @ApiProperty()
  @IsString()
  @MinLength(1)
  label!: string;

  @ApiProperty({ enum: MenuItemType })
  @IsEnum(MenuItemType)
  type!: MenuItemType;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  pageId?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  entryId?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  url?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  target?: string | null;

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

export class ReplaceMenuItemsDto {
  @ApiProperty({ type: [MenuItemInputDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => MenuItemInputDto)
  items!: MenuItemInputDto[];
}
