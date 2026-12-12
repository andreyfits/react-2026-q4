/** Raw shapes of the Open-Meteo geocoding API — snake_case as returned over the wire. */
export interface GeoResultDto {
  name?: string;
  latitude?: number;
  longitude?: number;
  country?: string;
  admin1?: string;
  population?: number;
}

export interface GeocodingResponseDto {
  results?: GeoResultDto[];
}
