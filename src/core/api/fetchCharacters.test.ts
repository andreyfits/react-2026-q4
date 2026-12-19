import { fetchCharacters, NoResultsError } from './fetchCharacters.ts';
import {
  jsonResponse,
  makeCharacterDto,
  makePageDto,
  stubFetch,
} from '../../testing/test-utils.ts';

describe('fetchCharacters', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('maps the payload into domain summaries with pagination facts', async () => {
    stubFetch(() =>
      jsonResponse(
        makePageDto([makeCharacterDto({ id: 7, name: 'Abradolf Lincler' })], {
          count: 42,
          pages: 3,
        }),
      ),
    );

    const result = await fetchCharacters(1, '');

    expect(result.totalPages).toBe(3);
    expect(result.totalCount).toBe(42);
    expect(result.characters[0]).toEqual({
      id: 7,
      name: 'Abradolf Lincler',
      status: 'Alive',
      species: 'Human',
      image: 'https://rickandmortyapi.com/api/character/avatar/1.jpeg',
    });
  });

  it('passes page and name filter as query params', async () => {
    let requestedUrl = '';
    vi.stubGlobal(
      'fetch',
      vi.fn((input: RequestInfo | URL) => {
        requestedUrl = String(input);
        return Promise.resolve(jsonResponse(makePageDto([])));
      }),
    );

    await fetchCharacters(3, 'rick');

    expect(requestedUrl).toContain('page=3');
    expect(requestedUrl).toContain('name=rick');
  });

  it('omits the name param for an empty search', async () => {
    let requestedUrl = '';
    vi.stubGlobal(
      'fetch',
      vi.fn((input: RequestInfo | URL) => {
        requestedUrl = String(input);
        return Promise.resolve(jsonResponse(makePageDto([])));
      }),
    );

    await fetchCharacters(1, '');

    expect(requestedUrl).not.toContain('name=');
  });

  it('translates the API 404 filter-miss into NoResultsError', async () => {
    stubFetch(() => jsonResponse({ error: 'There is nothing here' }, { status: 404 }));

    await expect(fetchCharacters(1, 'zzzz')).rejects.toBeInstanceOf(NoResultsError);
  });

  it('treats a 404 without the error payload shape as a plain failure', async () => {
    stubFetch(() => jsonResponse({ unexpected: true }, { status: 404 }));

    await expect(fetchCharacters(1, 'rick')).rejects.toThrow('404');
  });

  it('throws a plain error for other failure statuses', async () => {
    stubFetch(() => jsonResponse({}, { status: 500 }));

    await expect(fetchCharacters(1, '')).rejects.toThrow('500');
  });
});
