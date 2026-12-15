import { NextRequest, NextResponse } from "next/server";
import { asApiError } from "@/lib/coingecko";
import { getSolanaMarketTokens } from "@/lib/solana-market";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    const tokens = await getSolanaMarketTokens(
      request.nextUrl.searchParams.get("refresh") === "1" ? 0 : 60,
    );

    const solana = tokens.find((coin) => coin.id === "solana") ?? null;
    const volumeValues = tokens
      .map((coin) => coin.volume24h)
      .filter((value): value is number => typeof value === "number");
    const totalVolume24h =
      volumeValues.length > 0
        ? volumeValues.reduce((total, value) => total + value, 0)
        : null;
    const rankedByChange = tokens
      .filter(
        (coin) => typeof coin.priceChangePercentage24h === "number",
      )
      .sort((left, right) =>
        (right.priceChangePercentage24h ?? 0) -
        (left.priceChangePercentage24h ?? 0),
      );

    return NextResponse.json(
      {
        solana,
        solanaMarketCap: solana?.marketCap ?? null,
        totalVolume24h,
        tokenCount: tokens.length,
        tokens,
        topPerformers: rankedByChange.slice(0, 4),
        worstPerformers: rankedByChange.slice(-4).reverse(),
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
