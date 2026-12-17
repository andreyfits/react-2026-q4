/** Error whose message is safe to show to users directly. */
export class WeatherApiError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'WeatherApiError';
  }
}

export function isAbortError(error: unknown): boolean {
  // Duck-typed on purpose: instanceof DOMException is unreliable across realms
  // (iframes, jsdom) — the abort name is what matters.
  return (
    typeof error === 'object' &&
    error !== null &&
    'name' in error &&
    (error as { name: unknown }).name === 'AbortError'
  );
}

/** Turn any thrown value into a human-readable message. Never leaks technical noise to the UI. */
export function toUserMessage(error: unknown): string {
  if (error instanceof WeatherApiError) {
    return error.message;
  }
  if (error instanceof TypeError) {
    // fetch() rejects with TypeError on network failure / DNS / offline.
    return 'Network error. Check your internet connection and try again.';
  }
  return 'Something went wrong while contacting the weather service. Please try again.';
}
