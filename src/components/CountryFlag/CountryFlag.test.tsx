import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CountryFlag } from './CountryFlag.tsx';

describe('CountryFlag', () => {
  it('renders the flag image for the ISO country code, lowercased into the open-meteo url', () => {
    render(<CountryFlag countryCode="BY" country="Belarus" />);

    const flag = screen.getByRole('img', { name: 'Flag of Belarus' });
    expect(flag).toHaveAttribute('src', 'https://open-meteo.com/images/country-flags/by.svg');
    // Vector format: crisp at any density, so no srcset variants are needed.
    expect(flag).not.toHaveAttribute('srcset');
  });

  it('falls back to a generic label when the country name is unknown', () => {
    render(<CountryFlag countryCode="US" />);

    expect(screen.getByRole('img', { name: 'Country flag' })).toBeInTheDocument();
  });

  it('renders nothing when the API did not report a country code', () => {
    const { container } = render(<CountryFlag country="Belarus" />);

    expect(container).toBeEmptyDOMElement();
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });
});
