import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';

export class PaginationQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'page must be a whole number' })
  @Min(1, { message: 'page must be at least 1' })
  page: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'limit must be a number from 1 to 50' })
  @Min(1, { message: 'limit must be a number from 1 to 50' })
  @Max(50, { message: 'limit must be a number from 1 to 50' })
  limit: number = 10;
}

export interface PaginatedResult<T> {
  data: T[];
  page: number;
  limit: number;
  totalItems: number;
}

export function paginate<T>(data: T[], totalItems: number, query: PaginationQueryDto): PaginatedResult<T> {
  return { data, page: query.page, limit: query.limit, totalItems };
}
