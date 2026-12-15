import { NextRequest, NextResponse } from "next/server";
import { asApiError, fetchCoinGecko } from "@/lib/coingecko";
import type {
  CoinGeckoCoinIdentity,
  CoinGeckoMarket,
  CoinGeckoSearchCoin,
} from "@/lib/coin-gecko-types";
import { toMarketCoin } from "@/lib/coin-gecko-types";
import { getSolanaContractMap } from "@/lib/solana-market";

type CoinGeckoSearchResponse = {
  coins: CoinGeckoSearchCoin[];
};

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("q")?.trim() ?? "";
  if (query.length < 2 || query.length > 80) {
    return NextResponse.json(
      { error: "Search terms must be between 2 and 80 characters." },
      { status: 400 },
    );
  }

  try {
    const search = await fetchCoinGecko<CoinGeckoSearchResponse>(
      "/search",
      { query },
      60,
    );
    const contracts = await getSolanaContractMap();
    const ids = search.coins
      .filter((coin) => coin.id === "solana" || contracts.has(coin.id))
      .slice(0, 10)
      .map((coin) => coin.id);
    if (ids.length === 0) {
      return NextResponse.json({ coins: [] });
    }

    const markets = await fetchCoinGecko<CoinGeckoMarket[]>(
      "/coins/markets",
      {
        vs_currency: "usd",
        ids: ids.join(","),
        order: "market_cap_desc",
        per_page: String(ids.length),
        page: "1",
        price_change_percentage: "24h",
      },
      60,
    );
    const byId = new Map(markets.map((coin) => [coin.id, coin]));
    const coins = ids
      .map((id) => byId.get(id))
      .filter((coin): coin is CoinGeckoMarket => coin !== undefined)
      .map((coin) => toMarketCoin(coin, contracts.get(coin.id) ?? null));

    return NextResponse.json(
      { coins },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    const result = asApiError(error);
    return NextResponse.json(
      { error: result.message },
      { status: result.status, headers: { "Cache-Control": "no-store" } },
    );
  }
}
