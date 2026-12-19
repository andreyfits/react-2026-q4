/**
 * Shared helpers for mocking fetch in tests. No real network ever happens:
 * every test that exercises the service layer stubs globalThis.fetch first.
 */
import type { CharacterDto, CharacterPageDto } from '../core/api/rickAndMorty.dto.ts';

export function jsonResponse(body: unknown, init: { status?: number } = {}): Response {
  const status = init.status ?? 200;
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function isErrorLike(value: unknown): value is Error {
  // Responses carry no `message`; Errors and DOMExceptions do — and DOMException is not
  // guaranteed to be instanceof Error in every realm (jsdom), so discriminate structurally.
  return typeof value === 'object' && value !== null && 'message' in value;
}

/** A fetch mock (vi.fn spy) routing URLs to the given payloads. */
export function createFetchMock(
  handler: (url: string) => Response | Promise<Response> | Error,
): typeof fetch {
  const mock = vi.fn((input: RequestInfo | URL): Promise<Response> => {
    const url = String(input);
    const outcome = handler(url);
    if (isErrorLike(outcome)) {
      return Promise.reject(outcome);
    }
    return Promise.resolve(outcome);
  });
  return mock as unknown as typeof fetch;
}

export function stubFetch(handler: (url: string) => Response | Error): void {
  vi.stubGlobal('fetch', createFetchMock(handler));
}

/** Builds an API-shaped character payload with overridable fields. */
export function makeCharacterDto(overrides: Partial<CharacterDto> = {}): CharacterDto {
  return {
    id: 1,
    name: 'Rick Sanchez',
    status: 'Alive',
    species: 'Human',
    gender: 'Male',
    image: 'https://rickandmortyapi.com/api/character/avatar/1.jpeg',
    origin: { name: 'Earth (C-137)' },
    location: { name: 'Citadel of Ricks' },
    episode: [
      'https://rickandmortyapi.com/api/episode/1',
      'https://rickandmortyapi.com/api/episode/2',
    ],
    ...overrides,
  };
}

/** A one-page list payload — 20 entries per page is the API's fixed page size. */
export function makePageDto(
  results: CharacterDto[],
  info?: { count: number; pages: number },
): CharacterPageDto {
  return { info: info ?? { count: results.length, pages: 1 }, results };
}

/** Three named characters — enough to exercise list rendering and pagination. */
export const RICK = makeCharacterDto({ id: 1, name: 'Rick Sanchez' });
export const MORTY = makeCharacterDto({
  id: 2,
  name: 'Morty Smith',
  image: 'https://rickandmortyapi.com/api/character/avatar/2.jpeg',
});
export const SUMMER = makeCharacterDto({
  id: 3,
  name: 'Summer Smith',
  image: 'https://rickandmortyapi.com/api/character/avatar/3.jpeg',
});

/** Route list vs detail URLs to different payloads in one mock. */
export function catalogFetch(
  list: (url: string) => Response | Error,
  detail: (url: string) => Response | Error,
): typeof fetch {
  return createFetchMock((url) =>
    // Detail URLs end in /character/<id>; list URLs carry the query string instead.
    /\/character\/\d+($|\?)/u.test(url) ? detail(url) : list(url),
  );
}
