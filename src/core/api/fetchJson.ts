import { isAbortError, toUserMessage, WeatherApiError } from './errors.ts';

/**
 * Shared fetch-and-parse-JSON helper for the Open-Meteo endpoints.
 * Abort errors pass through untouched (callers use them to detect cancellation);
 * everything else becomes a WeatherApiError with a user-readable message.
 */
export async function fetchJson(url: string, signal: AbortSignal): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(url, { signal });
  } catch (error) {
    if (isAbortError(error)) {
      throw error;
    }
    throw new WeatherApiError(toUserMessage(error));
  }
  if (!response.ok) {
    throw new WeatherApiError(
      `The weather service is unavailable right now (HTTP ${response.status}). Please try again later.`,
    );
  }
  try {
    return await response.json();
  } catch {
    throw new WeatherApiError('The weather service returned an unreadable response.');
  }
}
