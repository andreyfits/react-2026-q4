/** Raw payload shapes of the Rick & Morty REST API — snake_case and all. */

export interface CharacterDto {
  id: number;
  name: string;
  status: string;
  species: string;
  gender: string;
  image: string;
  origin: { name: string };
  location: { name: string };
  episode: string[];
}

export interface CharacterPageDto {
  info: {
    count: number;
    pages: number;
  };
  results: CharacterDto[];
}

/** The API answers filter misses with HTTP 404 and this body — not with an empty list. */
export interface ApiErrorDto {
  error: string;
}
