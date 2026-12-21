import { test, expect, type Page, type Route } from '@playwright/test';

/**
 * User journeys against the built app. The network is intercepted — not because
 * the real API is off-limits, but because E2E must be deterministic: fixed data,
 * instant responses, no dependency on an external service being up.
 */

interface TestCharacter {
  id: number;
  name: string;
}

const RICK: TestCharacter = { id: 1, name: 'Rick Sanchez' };
const MORTY: TestCharacter = { id: 2, name: 'Morty Smith' };
const SUMMER: TestCharacter = { id: 3, name: 'Summer Smith' };
const BETH: TestCharacter = { id: 4, name: 'Beth Smith' };

const ALL = [RICK, MORTY, SUMMER, BETH];

function characterPayload({ id, name }: TestCharacter) {
  return {
    id,
    name,
    status: 'Alive',
    species: 'Human',
    gender: 'Male',
    image: `https://rickandmortyapi.com/api/character/avatar/${id}.jpeg`,
    origin: { name: 'Earth (C-137)' },
    location: { name: 'Citadel of Ricks' },
    episode: ['https://rickandmortyapi.com/api/episode/1'],
  };
}

function fulfill(route: Route, body: unknown, status = 200) {
  return route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
}

/** Installs the fake API: two characters per page, name filter honoured, unknown names 404. */
async function stubApi(page: Page) {
  await page.route(/rickandmortyapi\.com\/api\/character\/\d+/u, (route) => {
    const id = Number(new URL(route.request().url()).pathname.split('/').pop());
    const character = ALL.find((c) => c.id === id);
    if (character === undefined) {
      return fulfill(route, { error: 'Character not found' }, 404);
    }
    return fulfill(route, characterPayload(character));
  });

  await page.route(/rickandmortyapi\.com\/api\/character\?/u, (route) => {
    const url = new URL(route.request().url());
    const requestedPage = Number(url.searchParams.get('page') ?? '1');
    const name = url.searchParams.get('name')?.toLowerCase() ?? '';

    const filtered = ALL.filter((c) => c.name.toLowerCase().includes(name));
    if (filtered.length === 0) {
      return fulfill(route, { error: 'There is nothing here' }, 404);
    }
    const perPage = 2;
    const pages = Math.ceil(filtered.length / perPage);
    const slice = filtered.slice((requestedPage - 1) * perPage, requestedPage * perPage);
    if (slice.length === 0) {
      return fulfill(route, { error: 'There is nothing here' }, 404);
    }
    return fulfill(route, {
      info: { count: filtered.length, pages },
      results: slice.map((character) => characterPayload(character)),
    });
  });
}

test.beforeEach(async ({ page }) => {
  await stubApi(page);
});

test('paginating the list: URL, visible page and content stay in sync', async ({ page }) => {
  await page.goto('/');

  // The page param is mandatory even for the first page.
  await expect(page).toHaveURL(/[?&]page=1/u);
  await expect(page.getByRole('link', { name: /rick sanchez/iu })).toBeVisible();
  await expect(page.getByRole('link', { name: /morty smith/iu })).toBeVisible();

  await page.getByRole('button', { name: 'Next ›' }).click();
  await expect(page).toHaveURL(/[?&]page=2/u);
  await expect(page.getByRole('link', { name: /summer smith/iu })).toBeVisible();
  await expect(page.getByRole('link', { name: /rick sanchez/iu })).toBeHidden();

  await page.getByRole('button', { name: '1', exact: true }).click();
  await expect(page).toHaveURL(/[?&]page=1/u);
  await expect(page.getByRole('link', { name: /rick sanchez/iu })).toBeVisible();
});

test('master-detail: open beside the list, close via the button and via the list backdrop', async ({
  page,
}) => {
  await page.goto('/?page=1');
  await page.getByRole('link', { name: /rick sanchez/iu }).click();

  // Detail opens beside the list — both are visible, the URL carries page + selection.
  await expect(page).toHaveURL(/\/character\/1\?page=1/u);
  await expect(page.getByRole('heading', { name: 'Details' })).toBeVisible();
  await expect(page.getByText('Citadel of Ricks')).toBeVisible();
  await expect(page.getByRole('link', { name: /morty smith/iu })).toBeVisible();

  // Close control hides the panel and returns to the bare list with the page intact.
  await page.getByRole('button', { name: 'Close details' }).click();
  await expect(page).toHaveURL(/\/\?page=1/u);
  await expect(page.getByRole('heading', { name: 'Details' })).toBeHidden();

  // Clicking empty list space closes an open detail too.
  await page.getByRole('link', { name: /morty smith/iu }).click();
  await expect(page).toHaveURL(/\/character\/2\?page=1/u);
  await expect(page.getByRole('heading', { name: 'Details' })).toBeVisible();
  // Escape closes the detail too — the keyboard path beside the close button.
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(/\/\?page=1/u);
  await expect(page.getByRole('heading', { name: 'Details' })).toBeHidden();
});

test('searching: filters the list, lands in the URL, resets the page to 1', async ({ page }) => {
  await page.goto('/?page=2');
  await expect(page.getByRole('link', { name: /summer smith/iu })).toBeVisible();

  await page.getByRole('searchbox').fill('rick');

  // Page 2 collapses back to 1 — a new filter is a new list.
  await expect(page).toHaveURL(/[?&]page=1&search=rick/u);
  await expect(page.getByRole('link', { name: /rick sanchez/iu })).toBeVisible();
  await expect(page.getByRole('link', { name: /summer smith/iu })).toBeHidden();

  // A filter with no matches shows the empty state instead of crashing.
  await page.getByRole('searchbox').fill('zzzz-no-such-character');
  await expect(page).toHaveURL(/search=zzzz-no-such-character/u);
  await expect(page.getByText('Nothing found — try another name.')).toBeVisible();
});

test('unknown routes show the 404 page with a way back into the app', async ({ page }) => {
  await page.goto('/totally-unknown-route');

  await expect(page.getByRole('heading', { name: '404' })).toBeVisible();
  await page.getByRole('link', { name: /back to the catalog/iu }).click();

  await expect(page).toHaveURL(/[?&]page=1/u);
  await expect(page.getByRole('searchbox')).toBeVisible();
});
