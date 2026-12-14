import { NextRequest, NextResponse } from "next/server";
import { asApiError, fetchCoinGecko } from "@/lib/coingecko";
import type { CoinGeckoMarket } from "@/lib/coin-gecko-types";
import { toMarketCoin } from "@/lib/coin-gecko-types";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    const markets = await fetchCoinGecko<CoinGeckoMarket[]>(
      "/coins/markets",
      {
        vs_currency: "usd",
        category: "solana-ecosystem",
        order: "market_cap_desc",
        per_page: "100",
        page: "1",
        price_change_percentage: "24h",
      },
      request.nextUrl.searchParams.get("refresh") === "1" ? 0 : 60,
    );

    const solana = markets.find((coin) => coin.id === "solana") ?? null;
    const volumeValues = markets
      .map((coin) => coin.total_volume)
      .filter((value): value is number => typeof value === "number");
    const totalVolume24h =
      volumeValues.length > 0
        ? volumeValues.reduce((total, value) => total + value, 0)
        : null;
    const rankedByChange = markets
      .filter(
        (coin): coin is CoinGeckoMarket & { price_change_percentage_24h: number } =>
          typeof coin.price_change_percentage_24h === "number",
      )
      .sort(
        (left, right) =>
          right.price_change_percentage_24h -
          left.price_change_percentage_24h,
      );

    return NextResponse.json(
      {
        solana: solana ? toMarketCoin(solana) : null,
        solanaMarketCap: solana?.market_cap ?? null,
        totalVolume24h,
        tokenCount: markets.length,
        tokens: markets.map(toMarketCoin),
        topPerformers: rankedByChange.slice(0, 4).map(toMarketCoin),
        worstPerformers: rankedByChange.slice(-4).reverse().map(toMarketCoin),
        updatedAt: new Date().toISOString(),
      },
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
