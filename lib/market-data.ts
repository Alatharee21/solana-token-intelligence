export type MarketCoin = {
  id: string;
  name: string;
  symbol: string;
  image: string | null;
  currentPrice: number | null;
  marketCap: number | null;
  volume24h: number | null;
  priceChangePercentage24h: number | null;
  marketCapChangePercentage24h: number | null;
  marketCapRank: number | null;
  lastUpdated: string | null;
  assetPlatformId: "solana" | null;
  contractAddress: string | null;
  isNativeAsset: boolean;
};

export type MarketSummary = {
  solana: MarketCoin | null;
  solanaMarketCap: number | null;
  totalVolume24h: number | null;
  tokenCount: number;
  tokens: MarketCoin[];
  topPerformers: MarketCoin[];
  worstPerformers: MarketCoin[];
  updatedAt: string;
};

export type ChartPoint = {
  timestamp: number;
  price: number;
};

export type ChartHistory = {
  prices: ChartPoint[];
  volumes: ChartPoint[];
};

export type SearchResponse = {
  coins: MarketCoin[];
};

export type QuickCheckResponse = {
  liquidityUsd: number | null;
  volume24hUsd: number | null;
  volumeLiquidityRatio: number | null;
  topHolderConcentration: number | null;
  topHolderCount: number | null;
  holderDataAvailable: boolean;
  mintAuthority: "unavailable";
  freezeAuthority: "unavailable";
};

export function formatCurrency(value: number | null, compact = false): string {
  if (value === null || !Number.isFinite(value)) return "—";

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    notation: compact ? "compact" : "standard",
    maximumSignificantDigits: compact ? 4 : 6,
  }).format(value);
}

export function formatPercentage(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return "—";
  const formatted = `${value > 0 ? "+" : ""}${value.toFixed(2)}%`;
  return formatted;
}

export function formatTimestamp(value: string | null): string {
  if (!value) return "Not available";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not available";
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}
