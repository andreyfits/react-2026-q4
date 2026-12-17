import { render, screen } from '@testing-library/react';
import type { SavedLocation } from '../../core/types.ts';
import { SavedLocations } from './SavedLocations.tsx';
import { jsonResponse, stubFetch, makeWeather } from '../../testing/test-utils.ts';
import { MINSK_FORECAST } from '../../testing/test-utils.ts';

function makeLocation(id: string, name: string): SavedLocation {
  return {
    id,
    name,
    latitude: 1,
    longitude: 2,
    units: 'metric',
    weather: makeWeather(),
    status: 'success',
  };
}

describe('SavedLocations', () => {
  beforeEach(() => {
    stubFetch(() => jsonResponse(MINSK_FORECAST));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('explains how saving works when the collection is empty', () => {
    render(<SavedLocations locations={[]} dispatch={() => {}} />);
    expect(screen.getByText(/nothing saved yet/iu)).toBeInTheDocument();
  });

  it('renders every saved location', () => {
    render(
      <SavedLocations
        locations={[makeLocation('a', 'Berlin — Germany'), makeLocation('b', 'Minsk — Belarus')]}
        dispatch={() => {}}
      />,
    );
    expect(screen.getByText('Berlin — Germany')).toBeInTheDocument();
    expect(screen.getByText('Minsk — Belarus')).toBeInTheDocument();
  });
});
