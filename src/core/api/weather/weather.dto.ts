/** Raw shape of the Open-Meteo forecast API — snake_case as returned over the wire. */
export interface ForecastResponseDto {
  current?: {
    temperature_2m?: number;
    relative_humidity_2m?: number;
    apparent_temperature?: number;
    weather_code?: number;
    wind_speed_10m?: number;
    wind_direction_10m?: number;
  };
}
