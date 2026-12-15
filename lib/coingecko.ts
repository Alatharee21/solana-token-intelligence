import "server-only";

const COINGECKO_API_BASE = "https://pro-api.coingecko.com/api/v3";

export class CoinGeckoError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "CoinGeckoError";
  }
}

export async function fetchCoinGecko<T>(
  path: string,
  params: Record<string, string>,
  revalidateSeconds: number,
  useNextCache = true,
): Promise<T> {
  const apiKey = process.env.COINGECKO_PRO_API_KEY;
  if (!apiKey) {
    throw new CoinGeckoError(
      "CoinGecko Pro API key is not configured. Set COINGECKO_PRO_API_KEY on the server.",
      503,
    );
  }

  const url = new URL(`${COINGECKO_API_BASE}${path}`);
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value);
  }

  const cacheOptions =
    !useNextCache || revalidateSeconds === 0
      ? { cache: "no-store" as const }
      : { next: { revalidate: revalidateSeconds } };

  let response: Response;
  try {
    response = await fetch(url, {
      headers: {
        accept: "application/json",
        "x-cg-pro-api-key": apiKey,
      },
      ...cacheOptions,
      signal: AbortSignal.timeout(15_000),
    });
  } catch (error) {
    console.error("CoinGecko request failed before receiving a response", {
      path,
      error: error instanceof Error ? error.message : "Unknown network error",
    });
    throw new CoinGeckoError(
      "Could not reach CoinGecko. Check your connection and try again.",
      502,
    );
  }

  if (!response.ok) {
    console.error("CoinGecko returned an unsuccessful response", {
      path,
      status: response.status,
    });

    if (response.status === 429) {
      throw new CoinGeckoError(
        "CoinGecko rate limit reached. Please wait a moment before retrying.",
        429,
      );
    }
    if (response.status === 401) {
      throw new CoinGeckoError(
        "CoinGecko rejected the server API key. Check COINGECKO_PRO_API_KEY.",
        502,
      );
    }
    if (response.status === 403) {
      throw new CoinGeckoError(
        "Your CoinGecko plan does not allow this request.",
        502,
      );
    }
    throw new CoinGeckoError(
      "CoinGecko is temporarily unavailable. Please try again.",
      502,
    );
  }

  return (await response.json()) as T;
}

export function asApiError(error: unknown): {
  status: number;
  message: string;
} {
  if (error instanceof CoinGeckoError) {
    return { status: error.status, message: error.message };
  }

  console.error("Unexpected CoinGecko route error", error);
  return {
    status: 500,
    message: "An unexpected error occurred while loading market data.",
  };
}
