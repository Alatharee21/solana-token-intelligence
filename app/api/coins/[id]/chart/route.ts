import { NextRequest, NextResponse } from "next/server";
import { asApiError, fetchCoinGecko } from "@/lib/coingecko";
import type { CoinGeckoMarketChart } from "@/lib/coin-gecko-types";

const supportedDayRanges = new Set(["1", "7", "30"]);

export const runtime = "nodejs";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const days = request.nextUrl.searchParams.get("days") ?? "1";
  if (!/^[a-z0-9-]+$/.test(id)) {
    return NextResponse.json({ error: "Invalid coin ID." }, { status: 400 });
  }
  if (!supportedDayRanges.has(days)) {
    return NextResponse.json(
      { error: "Supported chart ranges are 1, 7, and 30 days." },
      { status: 400 },
    );
  }

  try {
    const chart = await fetchCoinGecko<CoinGeckoMarketChart>(
      `/coins/${encodeURIComponent(id)}/market_chart`,
      { vs_currency: "usd", days },
      300,
    );

    return NextResponse.json(
      {
        prices: chart.prices.map(([timestamp, price]) => ({
          timestamp,
          price,
        })),
        volumes: chart.total_volumes.map(([timestamp, price]) => ({
          timestamp,
          price,
        })),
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
