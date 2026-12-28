# Homebook in-app media search contract

## Client configuration

Set `EXPO_PUBLIC_HOMEBOOK_API_URL` to the HTTPS base URL of the Homebook search service before building the app. Local development may use an HTTP localhost URL. Do not put provider secrets, API keys, or private credentials in an Expo public environment variable: values prefixed with `EXPO_PUBLIC_` are embedded in the client bundle.

The app calls:

```
GET /v1/media/search?source=bilibili&q=<encoded title>
Accept: application/json
```

## Response

```json
{
  "results": [
    {
      "id": "provider-stable-id",
      "sourceId": "bilibili",
      "sourceName": "Bilibili",
      "title": "Example title",
      "description": "Optional summary",
      "thumbnailUrl": "https://cdn.example.org/poster.jpg",
      "webUrl": "https://www.bilibili.com/",
      "year": "2025",
      "category": "Movie",
      "duration": "1h 40m"
    }
  ],
  "related": []
}
```

Both arrays may be empty. Invalid records are ignored. The client only accepts HTTPS result and thumbnail URLs. Search requests time out after 15 seconds and are cancelled when a newer search starts or the screen unmounts.

## Provider and rights boundary

The service must use a provider-authorized API or another explicitly permitted integration. It must not scrape Bilibili pages, evade access controls, reverse engineer protected playback URLs, or proxy/copy media without permission. The client deliberately contains no Bilibili scraping logic and no provider credentials.

Search cards currently open the returned provider page. In-app playback is a separate milestone and must only be enabled for playback sources and formats the provider explicitly authorizes. The UI must not advertise playback quality unless the selected source actually supplies that rendition.

## Deployment

The app does not include a production search-service URL yet. Until an authorized service is deployed and configured, the search UI reports that in-app search is not connected. This is intentional; sample results are not fabricated.
