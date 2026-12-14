/** Raw shape of the Open-Meteo forecast API — snake_case as returned over the wire. */
export interface ForecastResponseDto {
  /** IANA timezone of the coordinates, present when the request asks for timezone=auto. */
  timezone?: string;
  current?: {
    /** Observation time as local ISO without offset — already local because of timezone=auto. */
    time?: string;
    temperature_2m?: number;
    relative_humidity_2m?: number;
    apparent_temperature?: number;
    weather_code?: number;
    wind_speed_10m?: number;
    wind_direction_10m?: number;
  };
}
