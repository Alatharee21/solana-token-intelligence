export type CoinGeckoMarket = {
  id: string;
  name: string;
  symbol: string;
  image?: string;
  current_price: number | null;
  market_cap: number | null;
  total_volume: number | null;
  price_change_percentage_24h: number | null;
  market_cap_change_percentage_24h?: number | null;
  market_cap_rank: number | null;
  last_updated: string | null;
};

export type CoinGeckoSearchCoin = {
  id: string;
  name: string;
  symbol: string;
};

export type CoinGeckoMarketChart = {
  prices: [number, number][];
};

export function toMarketCoin(coin: CoinGeckoMarket) {
  return {
    id: coin.id,
    name: coin.name,
    symbol: coin.symbol.toUpperCase(),
    image: coin.image ?? null,
    currentPrice: coin.current_price,
    marketCap: coin.market_cap,
    volume24h: coin.total_volume,
    priceChangePercentage24h: coin.price_change_percentage_24h,
    marketCapChangePercentage24h:
      coin.market_cap_change_percentage_24h ?? null,
    marketCapRank: coin.market_cap_rank,
    lastUpdated: coin.last_updated,
  };
}
