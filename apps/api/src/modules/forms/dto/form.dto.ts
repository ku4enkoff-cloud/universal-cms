import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';

export class CreateFormDto {
  @ApiProperty({ example: 'contact' })
  @IsString()
  @Matches(/^[a-z][a-z0-9_-]*$/)
  slug!: string;

  @ApiProperty()
  @IsString()
  @MinLength(1)
  name!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  successMessage?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notifyEmail?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateFormDto extends PartialType(CreateFormDto) {}

export class FormFieldInputDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  id?: string;

  @ApiProperty()
  @IsString()
  key!: string;

  @ApiProperty()
  @IsString()
  label!: string;

  @ApiProperty({ example: 'text' })
  @IsString()
  fieldType!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsObject()
  options?: Record<string, unknown>;

  @ApiPropertyOptional()
  @IsOptional()
  @IsObject()
  validation?: Record<string, unknown>;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isRequired?: boolean;
}

export class ReplaceFieldsDto {
  @ApiProperty({ type: [FormFieldInputDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => FormFieldInputDto)
  fields!: FormFieldInputDto[];
}

export class UpdateSubmissionDto {
  @ApiProperty({ example: 'read' })
  @IsString()
  status!: string;
}
