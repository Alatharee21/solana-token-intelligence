# Solana Token Intelligence

A Next.js dashboard for researching the Solana token ecosystem with CoinGecko Pro market data.

## Run locally

1. Copy `.env.example` to `.env.local`.
2. Set `COINGECKO_PRO_API_KEY` in `.env.local`. Keep the Pro key server-side; do not prefix it with `NEXT_PUBLIC_`.
3. Install dependencies with `npm install`.
4. Start the development server with `npm run dev`.

The dashboard is available at `http://localhost:3000`.

## Data routes

- `GET /api/market` returns the first 100 market-cap-ranked coins in CoinGecko's `solana-ecosystem` category and derives the SOL overview, returned-asset count, combined 24-hour volume, and top/worst 24-hour performers from that response. `?refresh=1` bypasses the short upstream cache for manual refreshes.
- `GET /api/coins/{id}/chart?days=1|7|30` returns historical USD prices for a CoinGecko coin ID.
- `GET /api/coins/search?q={query}` searches CoinGecko and adds market information for up to 10 matching coins.

CoinGecko requests are made only from Next.js route handlers. The client calls these same-origin routes, so the Pro key is not sent to the browser. Missing data is rendered as unavailable rather than replaced with sample values.
