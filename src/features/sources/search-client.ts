import type { MediaSearchResponse, MediaSearchResult } from '@/features/sources/search-types';

const REQUEST_TIMEOUT_MS = 15_000;

function apiBaseUrl(): string | null {
  const configured = process.env.EXPO_PUBLIC_HOMEBOOK_API_URL?.trim();
  if (!configured) return null;

  try {
    const url = new URL(configured);
    if (url.protocol !== 'https:' && url.hostname !== 'localhost' && url.hostname !== '127.0.0.1') {
      return null;
    }
    return url.toString().replace(/\/$/, '');
  } catch {
    return null;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function optionalString(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

function parseResult(value: unknown): MediaSearchResult | null {
  if (!isRecord(value)) return null;

  const id = optionalString(value.id);
  const sourceId = optionalString(value.sourceId);
  const sourceName = optionalString(value.sourceName);
  const title = optionalString(value.title);
  const webUrl = optionalString(value.webUrl);

  if (!id || !sourceId || !sourceName || !title || !webUrl) return null;

  try {
    const url = new URL(webUrl);
    if (url.protocol !== 'https:') return null;
  } catch {
    return null;
  }

  const thumbnailUrl = optionalString(value.thumbnailUrl);
  let safeThumbnail: string | undefined;
  if (thumbnailUrl) {
    try {
      const url = new URL(thumbnailUrl);
      if (url.protocol === 'https:') safeThumbnail = url.toString();
    } catch {
      safeThumbnail = undefined;
    }
  }

  return {
    id,
    sourceId,
    sourceName,
    title,
    webUrl,
    thumbnailUrl: safeThumbnail,
    description: optionalString(value.description),
    year: optionalString(value.year),
    category: optionalString(value.category),
    duration: optionalString(value.duration),
    matchReason: optionalString(value.matchReason),
  };
}

function parseResponse(value: unknown): MediaSearchResponse {
  if (!isRecord(value)) throw new Error('The search service returned an invalid response.');

  const results = Array.isArray(value.results)
    ? value.results.map(parseResult).filter((item): item is MediaSearchResult => item !== null)
    : [];
  const related = Array.isArray(value.related)
    ? value.related.map(parseResult).filter((item): item is MediaSearchResult => item !== null)
    : [];

  return { results, related };
}

export async function searchMedia(
  sourceId: string,
  query: string,
  signal?: AbortSignal,
): Promise<MediaSearchResponse> {
  const baseUrl = apiBaseUrl();
  if (!baseUrl) {
    throw new Error(
      'In-app search is not connected yet. Configure EXPO_PUBLIC_HOMEBOOK_API_URL with the authorized Homebook search service.',
    );
  }

  const url = new URL('/v1/media/search', baseUrl);
  url.searchParams.set('source', sourceId);
  url.searchParams.set('q', query.trim());

  const timeout = new AbortController();
  const timeoutId = setTimeout(() => timeout.abort(), REQUEST_TIMEOUT_MS);
  const combined = new AbortController();
  const abort = () => combined.abort();
  signal?.addEventListener('abort', abort, { once: true });
  timeout.signal.addEventListener('abort', abort, { once: true });

  try {
    const response = await fetch(url.toString(), {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: combined.signal,
    });

    if (!response.ok) {
      throw new Error(
        response.status === 503
          ? 'The search service is temporarily unavailable.'
          : `Search failed (HTTP ${response.status}). Please try again.`,
      );
    }

    return parseResponse(await response.json());
  } catch (error) {
    if (combined.signal.aborted) {
      if (signal?.aborted) throw new Error('Search cancelled.');
      throw new Error('Search timed out. Please try again.');
    }
    if (error instanceof Error) throw error;
    throw new Error('Could not reach the Homebook search service.');
  } finally {
    clearTimeout(timeoutId);
    signal?.removeEventListener('abort', abort);
  }
}
