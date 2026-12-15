# Solana Token Intelligence (https://solana-token-intelligence.vercel.app)

A Next.js dashboard for exploring the Solana ecosystem with live market data from CoinGecko.

## Features

- Market overview for the Solana ecosystem, including market cap, combined 24-hour volume, and the number of returned assets.
- Market-cap-ranked token table with pagination.
- Top and worst 24-hour performers.
- Token search by name or symbol through CoinGecko.
- Token detail modal with price, market cap, volume, rank, update time, and 1-, 7-, or 30-day USD price history.
- Manual refresh controls with a short-lived cache for normal requests.
- Preliminary Solana token Quick Check using CoinGecko on-chain liquidity, volume, and top-holder data where available.
- Loading, error, and unavailable-data states.
- Responsive dashboard layout.

The project does not currently provide mint-address search, token comparison, a Solana RPC connection, or independent verification of mint or freeze authorities.

## Technology

| Technology | Use |
| --- | --- |
| Next.js 15 App Router | Application framework and server route handlers |
| React 18 | UI components and client state |
| TypeScript | Typed application code |
| Tailwind CSS 3 | Utility-based styling |
| Recharts | Historical price charts |
| CoinGecko Pro API | Market, search, chart, and on-chain data |

## Getting Started

### Prerequisites

- Node.js 20 or later
- npm
- A CoinGecko Pro API key

### Install and configure

```bash
npm install
cp .env.example .env.local
```

Add the key to `.env.local`:

```env
COINGECKO_PRO_API_KEY=your_key_here
```

The key is read only by server route handlers. Do not prefix it with `NEXT_PUBLIC_`, commit it, or expose it in client code.

### Run locally

```bash
npm run dev
```

Open `http://localhost:3000`.

### Production build

```bash
npm run build
npm start
```

Configure `COINGECKO_PRO_API_KEY` in the deployment environment before starting the production server.

## Environment Variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `COINGECKO_PRO_API_KEY` | Yes | Authenticates server-side requests to the CoinGecko Pro API |

[.env.example](.env.example) contains the variable name and a placeholder only.

## Data Flow

The browser communicates with same-origin Next.js route handlers. Each handler adds the server-side API key when it requests data from CoinGecko.

- `GET /api/market` retrieves up to 100 market-cap-ranked assets from CoinGecko's `solana-ecosystem` category, then filters results using CoinGecko's Solana platform-address mapping. It derives the Solana overview, combined 24-hour volume, and top/worst performers.
- `GET /api/coins/search?q={query}` searches CoinGecko and returns up to 10 matching assets that have a Solana platform mapping.
- `GET /api/coins/{id}/chart?days=1|7|30` retrieves USD prices and volumes for a CoinGecko coin ID.
- `GET /api/coins/{id}/quick-check?address={mint}` retrieves Solana on-chain liquidity, 24-hour volume, and top-holder percentages for a valid Solana mint address.

The market route caches normal requests for 60 seconds. `?refresh=1` bypasses that cache. Contract-address mappings are cached for 24 hours. Chart data is cached for 5 minutes.

The Quick Check is preliminary research only. It does not establish a token's legitimacy or security, and it does not report mint or freeze authority because those values are not verified through a Solana RPC endpoint. Holder data may be unavailable depending on the CoinGecko plan or endpoint response.

## Solana Scope

Solana is used as the application's data scope:

- Market results are selected from CoinGecko's `solana-ecosystem` category.
- Returned assets are cross-checked against CoinGecko's `platforms.solana` mappings.
- SPL token mint addresses are displayed when CoinGecko supplies them.
- Native SOL is identified separately and does not have a token mint address.
- Platform mappings and on-chain values are presented as CoinGecko metadata, not independent on-chain verification.

## Project Structure

```text
solana-token-intelligence/
├── app/
│   ├── api/
│   │   ├── coins/
│   │   │   ├── [id]/
│   │   │   │   ├── chart/route.ts
│   │   │   │   └── quick-check/route.ts
│   │   │   └── search/route.ts
│   │   └── market/route.ts
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx
├── components/
│   ├── dashboard.tsx
│   ├── icon.tsx
│   ├── market-chart.tsx
│   ├── sidebar.tsx
│   └── token-icon.tsx
├── docs/
│   └── screenshots/
├── lib/
│   ├── client-api.ts
│   ├── coin-gecko-types.ts
│   ├── coingecko.ts
│   ├── market-data.ts
│   └── solana-market.ts
├── public/
│   └── solana-logo.svg
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
├── tailwind.config.ts
└── tsconfig.json
```

## Screenshots

The repository has a `docs/screenshots/` directory for future screenshots. No screenshots are currently included because the project does not yet contain verified application captures.

## Data Attribution

Market and on-chain data is supplied by [CoinGecko](https://www.coingecko.com/en/api). The dashboard is an independent project and is not an official CoinGecko product.

## Notes

- The sidebar's Compare Tokens item is a placeholder; comparison is not implemented.
- The UI displays unavailable values as unavailable rather than substituting zero.
- The project uses USD for market values and chart data.
