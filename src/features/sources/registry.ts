export type MediaSource = {
  id: string;
  name: string;
  baseUrl: string;
  searchUrl: string;
  enabled: boolean;
  access: 'provider-search';
  downloads: 'provider-authorized-only';
  description: string;
};

// Sources are configuration, not a mirrored catalogue or a server-side database.
export const MEDIA_SOURCES: MediaSource[] = [
  {
    id: 'bilibili',
    name: 'Bilibili',
    baseUrl: 'https://www.bilibili.com',
    searchUrl: 'https://search.bilibili.com/all',
    enabled: true,
    access: 'provider-search',
    downloads: 'provider-authorized-only',
    description: 'Search Bilibili and continue on the provider. Homebook does not scrape or copy protected streams.',
  },
];

export function buildSourceSearchUrl(source: MediaSource, query: string): string {
  const url = new URL(source.searchUrl);
  url.searchParams.set('keyword', query.trim());
  return url.toString();
}
