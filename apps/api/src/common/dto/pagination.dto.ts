import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

export class PaginationQueryDto {
  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize?: number = 20;

  @ApiPropertyOptional({ description: 'Sort field; prefix with - for desc', example: '-updatedAt' })
  @IsOptional()
  @IsString()
  sort?: string = '-updatedAt';
}

export function buildPaginated<T>(
  data: T[],
  total: number,
  page: number,
  pageSize: number,
) {
  return {
    data,
    meta: {
      page,
      pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    },
  };
}

export function parseSort(sort = '-updatedAt'): { field: string; direction: 'asc' | 'desc' } {
  if (sort.startsWith('-')) {
    return { field: sort.slice(1) || 'updatedAt', direction: 'desc' };
  }
  return { field: sort || 'updatedAt', direction: 'asc' };
}
