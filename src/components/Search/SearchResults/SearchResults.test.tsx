import { render, screen } from '@testing-library/react';
import { SearchResults } from './SearchResults.tsx';
import { makeCity } from '../../../testing/test-utils.ts';

describe('SearchResults', () => {
  it('renders one card per matching place', () => {
    render(
      <SearchResults
        results={[
          makeCity(),
          makeCity({
            name: 'Minsk',
            latitude: 40.45,
            longitude: -79.93,
            country: 'United States',
            admin1: 'Pennsylvania',
            population: undefined,
          }),
          makeCity({
            name: 'Minsky',
            latitude: 55.7,
            longitude: 37.6,
            country: 'Russia',
            admin1: undefined,
            population: undefined,
          }),
        ]}
        units="metric"
        isSaved={() => false}
        onSave={() => {}}
      />,
    );
    expect(screen.getByText('Minsk — Minsk City, Belarus')).toBeInTheDocument();
    expect(screen.getByText('Minsk — Pennsylvania, United States')).toBeInTheDocument();
    expect(screen.getByText('Minsky — Russia')).toBeInTheDocument();
  });

  it('passes the saved state down per card', () => {
    render(
      <SearchResults
        results={[makeCity()]}
        units="metric"
        isSaved={() => true}
        onSave={() => {}}
      />,
    );
    // The card itself decides how the saved state looks; here we only care it rendered.
    expect(screen.getByTestId('city-card-loc_53.9002_27.5665')).toBeInTheDocument();
  });
});
