import { isAbortError, toUserMessage, WeatherApiError } from './errors.ts';

describe('isAbortError', () => {
  it('recognizes a real DOMException abort', () => {
    expect(isAbortError(new DOMException('aborted', 'AbortError'))).toBe(true);
  });

  it('recognizes cross-realm abort-shaped objects structurally', () => {
    // jsdom/iframes produce DOMExceptions that fail instanceof checks —
    // the detection must rely on the name alone.
    expect(isAbortError({ name: 'AbortError' })).toBe(true);
  });

  it('rejects non-abort values', () => {
    expect(isAbortError(new Error('boom'))).toBe(false);
    expect(isAbortError(null)).toBe(false);
    expect(isAbortError('AbortError')).toBe(false);
  });
});

describe('toUserMessage', () => {
  it('passes WeatherApiError messages through', () => {
    expect(toUserMessage(new WeatherApiError('readable'))).toBe('readable');
  });

  it('maps network TypeErrors to a connection hint', () => {
    expect(toUserMessage(new TypeError('fetch failed'))).toMatch(/internet connection/u);
  });

  it('hides technical details of unknown errors behind a generic message', () => {
    const message = toUserMessage(new Error('ECONNREFUSED 10.0.0.1:443'));
    expect(message).not.toContain('ECONNREFUSED');
    expect(message).toMatch(/something went wrong/iu);
  });
});
