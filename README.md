# Solana Token Intelligence

A Next.js dashboard for exploring the Solana token ecosystem with live CoinGecko Pro market data.

## Setup

1. Install Node.js 20 or later.
2. Install dependencies:

   ```bash
   npm install
   ```

3. Create your local environment file:

   ```bash
   cp .env.example .env.local
   ```

4. Add your CoinGecko Pro API key to `.env.local`:

   ```env
   COINGECKO_PRO_API_KEY=your_key_here
   ```

   Keep this key server-side. Do not prefix it with `NEXT_PUBLIC_` or add it to client-side code.

5. Start the development server:

   ```bash
   npm run dev
   ```

6. Open `http://localhost:3000`.

For a production build:

```bash
npm run build
npm run start
```

Configure `COINGECKO_PRO_API_KEY` in the deployment provider's environment settings when deploying.

## Environment variables

The repository includes [.env.example](.env.example), which contains variable names and placeholder values only:

```env
COINGECKO_PRO_API_KEY=your_key_here
```

Never commit `.env`, `.env.local`, or a real API key.

## How CoinGecko API was used

The application uses CoinGecko Pro endpoints through secure Next.js server route handlers:

- `/coins/markets` retrieves USD market data for the Solana ecosystem.
- `/coins/list?include_platform=true` maps CoinGecko coin IDs to Solana platform addresses.
- `/search` finds matching assets, which are then filtered to Solana-platform assets.
- `/coins/{id}/market_chart` retrieves historical USD prices and total volumes for 1-, 7-, and 30-day ranges.

The browser only calls same-origin `/api` routes. The API key is added to upstream requests by the server and is never sent to the browser. The dashboard shows unavailable data as unavailable rather than inventing fallback figures.

## How Solana is used

Solana is used as the application's data scope and identity model:

- The dashboard focuses on assets in CoinGecko's `solana-ecosystem` category.
- Each market result is cross-checked against CoinGecko's `platforms.solana` mapping so that unrelated cryptocurrencies are excluded.
- Solana token mint addresses are displayed when CoinGecko provides them.
- Native SOL is treated separately because it does not have a token mint address.
- CoinGecko platform mappings are labeled as market-source metadata, not as independent on-chain verification.

The project does not currently use a Solana RPC endpoint or independently verify token accounts, mint authorities, or other on-chain state.

## API routes

- `GET /api/market` returns the first 100 market-cap-ranked coins in CoinGecko's `solana-ecosystem` category and derives the SOL overview, returned-asset count, combined 24-hour volume, and top/worst 24-hour performers from that response. `?refresh=1` bypasses the short upstream cache for manual refreshes.
- `GET /api/coins/{id}/chart?days=1|7|30` returns historical USD prices and volumes for a CoinGecko coin ID.
- `GET /api/coins/search?q={query}` searches CoinGecko and returns market information for up to 10 matching Solana-platform coins.
