import { NextRequest, NextResponse } from "next/server";
import { asApiError, CoinGeckoError, fetchCoinGecko } from "@/lib/coingecko";

type OnchainTokenResponse = {
  data?: {
    attributes?: {
      total_reserve_in_usd?: string | null;
      volume_usd?: {
        h24?: string | null;
      };
    };
  };
};

type TopHoldersResponse = {
  data?: {
    attributes?: {
      holders?: Array<{
        percentage?: string | null;
      }>;
    };
  };
};

const SOLANA_ADDRESS_PATTERN = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

export const runtime = "nodejs";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const address = request.nextUrl.searchParams.get("address")?.trim() ?? "";

  if (!/^[a-z0-9-]+$/.test(id) || !SOLANA_ADDRESS_PATTERN.test(address)) {
    return NextResponse.json(
      {
        liquidityUsd: null,
        volume24hUsd: null,
        volumeLiquidityRatio: null,
        topHolderConcentration: null,
        topHolderCount: null,
        holderDataAvailable: false,
        mintAuthority: "unavailable",
        freezeAuthority: "unavailable",
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  try {
    const [tokenData, holdersData] = await Promise.all([
      fetchCoinGecko<OnchainTokenResponse>(
        `/onchain/networks/solana/tokens/${encodeURIComponent(address)}`,
        {},
        300,
      ),
      fetchCoinGecko<TopHoldersResponse>(
        `/onchain/networks/solana/tokens/${encodeURIComponent(address)}/top_holders`,
        { holders: "10" },
        300,
      ).catch((error: unknown) => {
        if (
          error instanceof CoinGeckoError &&
          (error.status === 403 || error.status === 429)
        ) {
          return null;
        }
        throw error;
      }),
    ]);

    const liquidityUsd = parseOptionalNumber(
      tokenData.data?.attributes?.total_reserve_in_usd,
    );
    const volume24hUsd = parseOptionalNumber(
      tokenData.data?.attributes?.volume_usd?.h24,
    );
    const volumeLiquidityRatio =
      liquidityUsd !== null && liquidityUsd > 0 && volume24hUsd !== null
        ? volume24hUsd / liquidityUsd
        : null;
    const holders =
      holdersData?.data?.attributes?.holders
        ?.map((holder) => parseOptionalNumber(holder.percentage))
        .filter((value): value is number => value !== null) ?? [];
    const topHolderConcentration =
      holders.length > 0
        ? holders.reduce((total, percentage) => total + percentage, 0)
        : null;

    return NextResponse.json(
      {
        liquidityUsd,
        volume24hUsd,
        volumeLiquidityRatio,
        topHolderConcentration,
        topHolderCount: holders.length,
        holderDataAvailable: holders.length > 0,
        mintAuthority: "unavailable",
        freezeAuthority: "unavailable",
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

function parseOptionalNumber(value: string | null | undefined): number | null {
  if (value === null || value === undefined) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}
