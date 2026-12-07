import { ApiPropertyOptional } from "@nestjs/swagger";
import { Type } from "class-transformer";
import { IsInt, IsOptional, IsString, Max, Min } from "class-validator";

/** Shared query DTO for every page-based collection endpoint. See plan/standards/api/pagination.md. */
export class PaginationQueryDto {
  @ApiPropertyOptional({ example: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ example: 20, default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  per_page?: number = 20;

  @ApiPropertyOptional({ example: "-created_at" })
  @IsOptional()
  @IsString()
  sort?: string;

  @ApiPropertyOptional({ example: "pairs" })
  @IsOptional()
  @IsString()
  search?: string;
}

const FILTER_QUERY_PATTERN = /^filter\[(?<field>.+)\]$/u;

/** Dynamic filter[field]=value params aren't bindable by a fixed DTO; read them manually. */
export function parseFilterQuery(query: Record<string, unknown>): Record<string, string> {
  const filters: Record<string, string> = {};
  for (const [key, value] of Object.entries(query)) {
    const match = FILTER_QUERY_PATTERN.exec(key);
    const field = match?.groups?.field;
    if (field && typeof value === "string") {
      filters[field] = value;
    }
  }
  return filters;
}
