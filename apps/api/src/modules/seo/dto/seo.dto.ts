import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { RedirectType } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  MinLength,
} from 'class-validator';

export class UpsertSeoDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  metaTitle?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  metaDescription?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  ogImageId?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  canonicalUrl?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  noindex?: boolean;

  @ApiPropertyOptional({
    description: 'Extra SEO payload (verification, robotsTxt, JSON-LD, etc.)',
    example: {
      googleSiteVerification: '…',
      yandexVerification: '…',
      robotsTxt: 'User-agent: *\nAllow: /',
    },
  })
  @IsOptional()
  @IsObject()
  extra?: Record<string, unknown>;
}

export class CreateRedirectDto {
  @ApiProperty({ example: '/old-path' })
  @IsString()
  @MinLength(1)
  fromPath!: string;

  @ApiProperty({ example: '/new-path' })
  @IsString()
  @MinLength(1)
  toPath!: string;

  @ApiPropertyOptional({ enum: RedirectType })
  @IsOptional()
  @IsEnum(RedirectType)
  type?: RedirectType;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateRedirectDto extends PartialType(CreateRedirectDto) {}
