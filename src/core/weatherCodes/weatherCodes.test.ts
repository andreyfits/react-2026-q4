import { describeWeatherCode } from './weatherCodes.ts';

describe('describeWeatherCode', () => {
  it('describes known WMO codes', () => {
    expect(describeWeatherCode(0)).toBe('Clear sky');
    expect(describeWeatherCode(95)).toBe('Thunderstorm');
    expect(describeWeatherCode(61)).toBe('Slight rain');
  });

  it('falls back for unknown codes', () => {
    expect(describeWeatherCode(12345)).toBe('Unknown weather');
  });
});
