/** Raw shapes of the Open-Meteo geocoding API — snake_case as returned over the wire. */
export interface GeoResultDto {
  name?: string;
  latitude?: number;
  longitude?: number;
  country?: string;
  country_code?: string;
  admin1?: string;
  population?: number;
  timezone?: string;
}

export interface GeocodingResponseDto {
  results?: GeoResultDto[];
}
