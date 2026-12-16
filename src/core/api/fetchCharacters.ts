import type { CharacterPage, CharacterSummary } from '../types.ts';
import type { CharacterDto, CharacterPageDto, ApiErrorDto } from './rickAndMorty.dto.ts';

const API_BASE = 'https://rickandmortyapi.com/api';

/** HTTP 404 from this API means "the filter matched nothing" — a valid empty result, not a failure. */
export class NoResultsError extends Error {
  constructor() {
    super('Nothing found for this search');
    this.name = 'NoResultsError';
  }
}

function toSummary(dto: CharacterDto): CharacterSummary {
  return {
    id: dto.id,
    name: dto.name,
    status: dto.status,
    species: dto.species,
    image: dto.image,
  };
}

/** Fetches one page of characters filtered by name. Throws NoResultsError on a filter miss. */
export async function fetchCharacters(
  page: number,
  search: string,
  signal?: AbortSignal,
): Promise<CharacterPage> {
  const params = new URLSearchParams({ page: String(page) });
  if (search !== '') {
    params.set('name', search);
  }
  const response = await fetch(`${API_BASE}/character?${params.toString()}`, { signal });

  if (response.status === 404) {
    const body = (await response.json()) as ApiErrorDto;
    if (typeof body.error === 'string') {
      throw new NoResultsError();
    }
  }
  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`);
  }

  const data = (await response.json()) as CharacterPageDto;
  return {
    characters: data.results.map(toSummary),
    totalPages: data.info.pages,
    totalCount: data.info.count,
  };
}
