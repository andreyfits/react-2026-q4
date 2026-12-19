import { CharacterNotFoundError, fetchCharacterById } from './fetchCharacterById.ts';
import { jsonResponse, makeCharacterDto, stubFetch } from '../../testing/test-utils.ts';

describe('fetchCharacterById', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('maps the payload into the full detail shape', async () => {
    stubFetch(() => jsonResponse(makeCharacterDto({ id: 2, name: 'Morty Smith' })));

    const result = await fetchCharacterById(2);

    expect(result).toEqual({
      id: 2,
      name: 'Morty Smith',
      status: 'Alive',
      species: 'Human',
      gender: 'Male',
      image: 'https://rickandmortyapi.com/api/character/avatar/1.jpeg',
      origin: 'Earth (C-137)',
      location: 'Citadel of Ricks',
      episodeCount: 2,
    });
  });

  it('requests the character endpoint with the given id', async () => {
    let requestedUrl = '';
    vi.stubGlobal(
      'fetch',
      vi.fn((input: RequestInfo | URL) => {
        requestedUrl = String(input);
        return Promise.resolve(jsonResponse(makeCharacterDto()));
      }),
    );

    await fetchCharacterById(42);

    expect(requestedUrl).toContain('/character/42');
  });

  it('translates a 404 into CharacterNotFoundError', async () => {
    stubFetch(() => jsonResponse({ error: 'Character not found' }, { status: 404 }));

    await expect(fetchCharacterById(99999)).rejects.toBeInstanceOf(CharacterNotFoundError);
  });

  it('treats a 404 without the error payload shape as a plain failure', async () => {
    stubFetch(() => jsonResponse({ unexpected: true }, { status: 404 }));

    await expect(fetchCharacterById(1)).rejects.toThrow('404');
  });

  it('throws a plain error for other failure statuses', async () => {
    stubFetch(() => jsonResponse({}, { status: 503 }));

    await expect(fetchCharacterById(1)).rejects.toThrow('503');
  });
});
