import type { CharacterDetails } from '../types.ts';
import type { CharacterDto, ApiErrorDto } from './rickAndMorty.dto.ts';

const API_BASE = 'https://rickandmortyapi.com/api';

/** The detail endpoint 404s for ids that do not exist — distinct from a network failure. */
export class CharacterNotFoundError extends Error {
  constructor(id: number) {
    super(`Character ${id} does not exist`);
    this.name = 'CharacterNotFoundError';
  }
}

/** Fetches one character's full profile for the detail panel. */
export async function fetchCharacterById(
  id: number,
  signal?: AbortSignal,
): Promise<CharacterDetails> {
  const response = await fetch(`${API_BASE}/character/${id}`, { signal });

  if (response.status === 404) {
    const body = (await response.json()) as ApiErrorDto;
    if (typeof body.error === 'string') {
      throw new CharacterNotFoundError(id);
    }
  }
  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`);
  }

  const dto = (await response.json()) as CharacterDto;
  return {
    id: dto.id,
    name: dto.name,
    status: dto.status,
    species: dto.species,
    gender: dto.gender,
    image: dto.image,
    origin: dto.origin.name,
    location: dto.location.name,
    episodeCount: dto.episode.length,
  };
}
