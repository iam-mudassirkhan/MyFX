# Economic calendar and calculators

The calendar defaults to the official TradingView embedded widget, with Market updates directly below it. Both widgets require a connection to TradingView and display attribution. No Forex Factory data is fetched or republished. Review the [Forex Factory notices](https://www.forexfactory.com/notices?fr=1) before using its content.

## Connect an authorised provider

1. Obtain the provider's commercial display rights and confirm its available fields, limits and attribution requirements.
2. Implement a server-side endpoint such as `/api/economic-calendar`. Keep credentials on the server, cache responses within the provider's limits and return only authorised data. Do not expose credentials in `VITE_` variables.
3. Return JSON matching the contract below. Timestamps must include a UTC offset or `Z`. Values may be `null` when unavailable. Event IDs must be unique.
4. Set `VITE_ECONOMIC_CALENDAR_ENDPOINT=/api/economic-calendar` in the build environment and rebuild to replace the widget with the custom feed. Leave it blank for TradingView.

```json
{
  "source": "Authorised provider name",
  "updatedAt": "2026-01-01T12:00:00Z",
  "events": [
    {
      "id": "example-1",
      "time": "2026-01-01T13:00:00Z",
      "currency": "USD",
      "title": "Example event",
      "impact": "high",
      "actual": null,
      "forecast": null,
      "previous": null
    }
  ]
}
```

The client refreshes every five minutes and flags data older than 15 minutes. On refresh failure it labels any retained data as stale. The endpoint must be implemented and authorised separately. Calendar events and news articles are different feeds.

## Calculator assumptions

Calculators use user-entered forex units, prices, leverage and conversion rates. Conversion is account-currency units per one quote-currency unit. Standard pip size is 0.01 for JPY quotes and 0.0001 for the other listed pairs. Estimates exclude spreads, fees, financing and slippage. Position size is a mathematical estimate, not an order or a guaranteed loss limit. Check actual broker terms before trading.
