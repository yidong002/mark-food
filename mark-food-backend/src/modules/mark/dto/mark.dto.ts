import { IsString, IsNumber, IsArray, IsOptional, IsBoolean, Min, Max, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

class LocationDto {
  @IsNumber()
  latitude: number;

  @IsNumber()
  longitude: number;

  @IsString()
  address: string;

  @IsString()
  @IsOptional()
  name?: string;
}

export class CreateMarkDto {
  @IsString()
  tagId: string;

  @ValidateNested()
  @Type(() => LocationDto)
  location: LocationDto;

  @IsString()
  @IsOptional()
  comment?: string;

  @IsNumber()
  @Min(0)
  @Max(5)
  @IsOptional()
  rating?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  pricePerPerson?: number;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  photos?: string[];

  @IsBoolean()
  @IsOptional()
  isPublic?: boolean;
}

export class UpdateMarkDto {
  @IsString()
  @IsOptional()
  tagId?: string;

  @IsString()
  @IsOptional()
  comment?: string;

  @IsNumber()
  @Min(0)
  @Max(5)
  @IsOptional()
  rating?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  pricePerPerson?: number;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  photos?: string[];

  @IsBoolean()
  @IsOptional()
  isPublic?: boolean;
}

export class NearbyQueryDto {
  @IsNumber()
  @Type(() => Number)
  latitude: number;

  @IsNumber()
  @Type(() => Number)
  longitude: number;

  @IsNumber()
  @Min(500)
  @Max(50000)
  @Type(() => Number)
  @IsOptional()
  radius?: number; // 米，默认3000

  @IsString()
  @IsOptional()
  tagName?: string;

  @IsNumber()
  @Type(() => Number)
  @IsOptional()
  page?: number;

  @IsNumber()
  @Type(() => Number)
  @IsOptional()
  pageSize?: number;
}

export class SearchPlaceDto {
  @IsString()
  keyword: string;
}
