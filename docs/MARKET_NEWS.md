# Market news integration

The Market Insights page includes educational guides for forex, metals, indices, commodities and crypto, with key drivers, watch topics and research links. Market updates defaults to the official TradingView Top Stories embed with attribution. It requires a connection to TradingView. Live sentiment is not connected.

## Optional server endpoint

Set `VITE_MARKET_NEWS_ENDPOINT` to a same-origin path such as `/api/market-news` at build time to replace the widget with a custom feed. Leave it empty for TradingView. The application does not implement a server route or obtain a provider licence. Keep provider credentials on the server and confirm commercial display and redistribution rights before connecting a feed. Do not scrape or republish Forex Factory content without permission.

The endpoint should return JSON with this shape. Values below illustrate the contract only.

```json
{
  "source": "Authorised provider",
  "updatedAt": "2026-01-01T12:00:00Z",
  "articles": [{
    "id": "provider-unique-id",
    "category": "forex",
    "title": "Provider-approved headline",
    "summary": "Provider-approved summary",
    "source": "Publisher name",
    "publishedAt": "2026-01-01T11:55:00Z",
    "url": "https://publisher.example/article"
  }]
}
```

Categories are `forex`, `metals`, `indices`, `commodities` or `crypto`. Matching headlines appear in the selected guide when a custom feed is connected. Supply timezone-aware timestamps, unique article IDs and HTTPS article URLs without credentials. The frontend validates responses, refreshes every five minutes and marks data older than 30 minutes as stale. On a failed refresh it retains the last successful response with a warning. The server should enforce provider rate limits and appropriate caching.

Run `npm run test:market-insights` for local tests using mocked responses.
