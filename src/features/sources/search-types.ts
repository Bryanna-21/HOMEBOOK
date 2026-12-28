export type MediaSearchResult = {
  id: string;
  sourceId: string;
  sourceName: string;
  title: string;
  description?: string;
  thumbnailUrl?: string;
  webUrl: string;
  year?: string;
  category?: string;
  duration?: string;
  matchReason?: string;
};

export type MediaSearchResponse = {
  results: MediaSearchResult[];
  related: MediaSearchResult[];
};

export type MediaSearchState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; data: MediaSearchResponse }
  | { status: 'error'; message: string };
