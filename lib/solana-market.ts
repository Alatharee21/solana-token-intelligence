import "server-only";
import { fetchCoinGecko } from "@/lib/coingecko";
import type {
  CoinGeckoCoinIdentity,
  CoinGeckoMarket,
} from "@/lib/coin-gecko-types";
import { toMarketCoin } from "@/lib/coin-gecko-types";

const SOLANA_ECOSYSTEM_CATEGORY = "solana-ecosystem";
const CONTRACT_MAP_CACHE_MS = 86_400_000;

let contractMapCache:
  | {
      expiresAt: number;
      value: Map<string, string>;
    }
  | undefined;

export async function getSolanaContractMap(): Promise<Map<string, string>> {
  if (contractMapCache && contractMapCache.expiresAt > Date.now()) {
    return contractMapCache.value;
  }

  const coins = await fetchCoinGecko<CoinGeckoCoinIdentity[]>(
    "/coins/list",
    { include_platform: "true" },
    86_400,
    false,
  );
  const contracts = new Map<string, string>();

  for (const coin of coins) {
    const address = coin.platforms?.solana?.trim();
    if (address) contracts.set(coin.id, address);
  }

  contractMapCache = {
    expiresAt: Date.now() + CONTRACT_MAP_CACHE_MS,
    value: contracts,
  };

  return contracts;
}

export async function getSolanaMarketTokens(
  marketRevalidateSeconds = 60,
) {
  const [markets, contracts] = await Promise.all([
    fetchCoinGecko<CoinGeckoMarket[]>(
      "/coins/markets",
      {
        vs_currency: "usd",
        category: SOLANA_ECOSYSTEM_CATEGORY,
        order: "market_cap_desc",
        per_page: "100",
        page: "1",
        price_change_percentage: "24h",
      },
      marketRevalidateSeconds,
    ),
    getSolanaContractMap(),
  ]);

  return markets
    .filter((coin) => coin.id === "solana" || contracts.has(coin.id))
    .map((coin) => toMarketCoin(coin, contracts.get(coin.id) ?? null));
}
