"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/icon";
import MarketChart from "@/components/market-chart";
import Sidebar from "@/components/sidebar";
import TokenIcon from "@/components/token-icon";
import { fetchJson } from "@/lib/client-api";
import {
  formatCurrency,
  formatPercentage,
  formatTimestamp,
  type MarketCoin,
  type MarketSummary,
  type QuickCheckResponse,
  type SearchResponse,
} from "@/lib/market-data";

const TOKENS_PER_PAGE = 10;
const LOW_LIQUIDITY_THRESHOLD_USD = 50_000;
const MODERATE_LIQUIDITY_THRESHOLD_USD = 250_000;

type QuickCheckStatus = "low-concern" | "caution" | "needs-review" | "unavailable";

function getQuickCheckStatus(
  status: QuickCheckStatus,
): { label: string; className: string } {
  switch (status) {
    case "low-concern":
      return { label: "Low Concern", className: "quick-check-low" };
    case "caution":
      return { label: "Caution", className: "quick-check-caution" };
    case "needs-review":
      return { label: "Needs Review", className: "quick-check-review" };
    default:
      return { label: "Data unavailable", className: "quick-check-unavailable" };
  }
}

function QuickCheckIndicator({
  title,
  status,
  value,
  explanation,
}: {
  title: string;
  status: QuickCheckStatus;
  value: string;
  explanation: string;
}) {
  const badge = getQuickCheckStatus(status);
  return (
    <div className="quick-check-row">
      <div>
        <strong>{title}</strong>
        <span>{explanation}</span>
      </div>
      <div className="quick-check-result">
        <span className={`quick-check-badge ${badge.className}`}>{badge.label}</span>
        <strong>{value}</strong>
      </div>
    </div>
  );
}

function QuickCheck({ token }: { token: MarketCoin }) {
  const [data, setData] = useState<QuickCheckResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token.contractAddress) {
      setData(null);
      setError(null);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    setError(null);
    setData(null);

    fetchJson<QuickCheckResponse>(
      `/api/coins/${encodeURIComponent(token.id)}/quick-check?address=${encodeURIComponent(token.contractAddress)}`,
      controller.signal,
    )
      .then(setData)
      .catch((requestError: unknown) => {
        if (controller.signal.aborted) return;
        setError(
          requestError instanceof Error
            ? requestError.message
            : "Quick Check data could not be loaded.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [token.contractAddress, token.id]);

  const liquidityStatus: QuickCheckStatus =
    data?.liquidityUsd === null || data?.liquidityUsd === undefined
      ? "unavailable"
      : data.liquidityUsd < LOW_LIQUIDITY_THRESHOLD_USD
        ? "needs-review"
        : data.liquidityUsd < MODERATE_LIQUIDITY_THRESHOLD_USD
          ? "caution"
          : "low-concern";
  const ratioStatus: QuickCheckStatus =
    data?.volumeLiquidityRatio === null ||
    data?.volumeLiquidityRatio === undefined
      ? "unavailable"
      : data.volumeLiquidityRatio > 2
        ? "needs-review"
        : data.volumeLiquidityRatio >= 0.5
          ? "caution"
          : "low-concern";
  const holderStatus: QuickCheckStatus =
    data?.holderDataAvailable &&
    data.topHolderConcentration !== null
      ? data.topHolderConcentration > 50
        ? "needs-review"
        : data.topHolderConcentration > 25
          ? "caution"
          : "low-concern"
      : "unavailable";

  return (
    <section className="quick-check" aria-labelledby="quick-check-title">
      <div className="quick-check-heading">
        <div>
          <div className="eyebrow">PRELIMINARY RESEARCH</div>
          <h2 id="quick-check-title">Solana Token Quick Check</h2>
        </div>
        <span className="quick-check-source">CoinGecko onchain data</span>
      </div>
      {loading ? (
        <div className="quick-check-message"><span className="spinner" /> Loading verified market indicators…</div>
      ) : error ? (
        <div className="quick-check-message quick-check-error">{error}</div>
      ) : (
        <div className="quick-check-list">
          <QuickCheckIndicator
            title="Liquidity"
            status={liquidityStatus}
            value={formatCurrency(data?.liquidityUsd ?? null, true)}
            explanation={
              liquidityStatus === "unavailable"
                ? "No verified Solana pool liquidity was returned."
                : "Below $50k: Needs Review; $50k–$250k: Caution; above $250k: Low Concern."
            }
          />
          <QuickCheckIndicator
            title="24h volume / liquidity"
            status={ratioStatus}
            value={
              data?.volumeLiquidityRatio === null ||
              data?.volumeLiquidityRatio === undefined
                ? "Data unavailable"
                : `${data.volumeLiquidityRatio.toFixed(2)}x`
            }
            explanation="A descriptive indicator only. Above 2x is flagged for review; it does not prove manipulation."
          />
          <QuickCheckIndicator
            title="Top 10 holder concentration"
            status={holderStatus}
            value={
              data?.topHolderConcentration === null ||
              data?.topHolderConcentration === undefined
                ? "Data unavailable"
                : `${data.topHolderConcentration.toFixed(2)}% across ${data.topHolderCount ?? 0} holders`
            }
            explanation={
              holderStatus === "unavailable"
                ? "Holder distribution is not available for this token."
                : "Above 50%: Needs Review; above 25%: Caution; 25% or less: Low Concern."
            }
          />
          <QuickCheckIndicator
            title="Mint authority"
            status="unavailable"
            value="Data unavailable"
            explanation="Not included because mint authority has not been verified through Solana RPC."
          />
          <QuickCheckIndicator
            title="Freeze authority"
            status="unavailable"
            value="Data unavailable"
            explanation="Not included because freeze authority has not been verified through Solana RPC."
          />
        </div>
      )}
      <p className="quick-check-disclaimer">
        Preliminary research only—not a security audit, legitimacy assessment, or investment advice.
      </p>
    </section>
  );
}

function MetricCard({
  label,
  value,
  detail,
  change,
  loading,
  index,
}: {
  label: string;
  value: string;
  detail: string;
  change?: number | null;
  loading: boolean;
  index: number;
}) {
  const hasChange = change !== undefined && change !== null;

  return (
    <article className={`metric-card metric-${index}`}>
      <div className="metric-top">
        <span className="metric-label">{label}</span>
        <span className="metric-icon">
          <Icon name={index === 2 ? "explore" : "trend"} />
        </span>
      </div>
      <div className={`metric-value${loading ? " loading-value" : ""}`}>
        {loading ? <span className="spinner" aria-label="Loading" /> : value}
      </div>
      <div className="metric-bottom">
        {hasChange ? (
          <span className={`metric-change ${change >= 0 ? "positive-text" : "negative-text"}`}>
            {formatPercentage(change)} <span className="metric-context">24h market cap</span>
          </span>
        ) : (
          <span className="metric-change">{detail}</span>
        )}
      </div>
    </article>
  );
}

function TokenRow({
  token,
  onSelect,
}: {
  token: MarketCoin;
  onSelect: (coin: MarketCoin) => void;
}) {
  const change = token.priceChangePercentage24h;

  return (
    <tr>
      <td>
        <button className="asset-cell asset-select" onClick={() => onSelect(token)} type="button">
          <TokenIcon image={token.image} symbol={token.symbol} />
          <span>
            <strong>{token.name}</strong>
            <small>{token.symbol}</small>
          </span>
        </button>
      </td>
      <td className="numeric-cell">{formatCurrency(token.currentPrice)}</td>
      <td>
        <span
          className={`table-change ${
            change === null ? "" : change >= 0 ? "positive-text" : "negative-text"
          }`}
        >
          {formatPercentage(change)}
        </span>
      </td>
      <td className="numeric-cell">{formatCurrency(token.marketCap, true)}</td>
      <td className="numeric-cell">{formatCurrency(token.volume24h, true)}</td>
      <td>
        <button
          className="row-action"
          type="button"
          aria-label={`View ${token.name} details`}
          onClick={() => onSelect(token)}
        >
          <Icon name="arrow" />
        </button>
      </td>
    </tr>
  );
}

function MoverList({
  title,
  coins,
  onSelect,
}: {
  title: string;
  coins: MarketCoin[];
  onSelect: (coin: MarketCoin) => void;
}) {
  return (
    <div className="mover-group">
      <div className="mover-group-title">{title}</div>
      {coins.length === 0 ? (
        <div className="mover-empty">No 24h change data available.</div>
      ) : (
        coins.slice(0, 3).map((token) => (
          <button
            className="mover-row mover-select"
            key={token.id}
            onClick={() => onSelect(token)}
            type="button"
          >
            <TokenIcon image={token.image} symbol={token.symbol} size="small" />
            <span className="mover-name">
              <strong>{token.symbol}</strong>
              <small>{token.name}</small>
            </span>
            <span className="mover-change">
              <strong className={
                token.priceChangePercentage24h === null
                  ? ""
                  : token.priceChangePercentage24h >= 0
                    ? "positive-text"
                    : "negative-text"
              }>
                {formatPercentage(token.priceChangePercentage24h)}
              </strong>
              <small>24h</small>
            </span>
          </button>
        ))
      )}
    </div>
  );
}

function TokenDetails({
  token,
  onClose,
}: {
  token: MarketCoin;
  onClose: () => void;
}) {
  const change = token.priceChangePercentage24h;

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        aria-labelledby="token-details-title"
        aria-modal="true"
        className="token-details"
        role="dialog"
      >
        <div className="details-heading">
          <div className="asset-cell">
            <TokenIcon image={token.image} symbol={token.symbol} />
            <span>
              <strong id="token-details-title">{token.name}</strong>
              <small>{token.symbol} · CoinGecko market data</small>
            </span>
          </div>
          <button className="details-close" type="button" onClick={onClose} aria-label="Close details">
            ×
          </button>
        </div>
        <div className="details-price">{formatCurrency(token.currentPrice)}</div>
        <div
          className={`details-change ${
            change === null ? "" : change >= 0 ? "positive-text" : "negative-text"
          }`}
        >
          {formatPercentage(change)} <span>24h</span>
        </div>
        <div className="details-grid">
          <div><small>Market cap</small><strong>{formatCurrency(token.marketCap, true)}</strong></div>
          <div><small>24h volume</small><strong>{formatCurrency(token.volume24h, true)}</strong></div>
          <div><small>Market cap rank</small><strong>{token.marketCapRank ?? "—"}</strong></div>
          <div><small>Source update</small><strong>{formatTimestamp(token.lastUpdated)}</strong></div>
        </div>
        <MarketChart
          coinId={token.id}
          coinName={token.name}
          compact
          currentPrice={token.currentPrice}
          priceChange={token.priceChangePercentage24h}
        />
        <QuickCheck token={token} />
        <p className="details-source">Market figures are supplied by CoinGecko Pro.</p>
      </section>
    </div>
  );
}

export default function Dashboard() {
  const [market, setMarket] = useState<MarketSummary | null>(null);
  const [marketLoading, setMarketLoading] = useState(true);
  const [marketError, setMarketError] = useState<string | null>(null);
  const [lastSuccess, setLastSuccess] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState<MarketCoin[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [selectedToken, setSelectedToken] = useState<MarketCoin | null>(null);
  const [currentPage, setCurrentPage] = useState(1);

  const loadMarket = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setMarketLoading(true);
    setMarketError(null);
    try {
      const endpoint = isRefresh ? "/api/market?refresh=1" : "/api/market";
      const response = await fetchJson<MarketSummary>(endpoint);
      setMarket(response);
      setCurrentPage(1);
      setLastSuccess(new Date().toISOString());
    } catch (error) {
      setMarketError(
        error instanceof Error ? error.message : "Could not load market data.",
      );
    } finally {
      setMarketLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadMarket();
  }, [loadMarket]);

  useEffect(() => {
    const normalizedQuery = query.trim();
    if (normalizedQuery.length < 2) {
      setSearchResults([]);
      setSearchError(null);
      setSearchLoading(false);
      return;
    }

    const controller = new AbortController();
    const timeout = window.setTimeout(() => {
      setSearchLoading(true);
      setSearchError(null);
      fetchJson<SearchResponse>(
        `/api/coins/search?q=${encodeURIComponent(normalizedQuery)}`,
        controller.signal,
      )
        .then((response) => setSearchResults(response.coins))
        .catch((error: unknown) => {
          if (controller.signal.aborted) return;
          setSearchResults([]);
          setSearchError(
            error instanceof Error ? error.message : "Token search failed.",
          );
        })
        .finally(() => {
          if (!controller.signal.aborted) setSearchLoading(false);
        });
    }, 350);

    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [query]);

  const totalPages = market
    ? Math.max(1, Math.ceil(market.tokens.length / TOKENS_PER_PAGE))
    : 1;
  const visibleTokens = useMemo(() => {
    if (!market) return [];
    const startIndex = (currentPage - 1) * TOKENS_PER_PAGE;
    return market.tokens.slice(startIndex, startIndex + TOKENS_PER_PAGE);
  }, [currentPage, market]);
  const solana = market?.solana ?? null;
  const chartToken = selectedToken ?? solana;

  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [currentPage, totalPages]);

  return (
    <div className="app-shell">
      <Sidebar />
      <main className="main-content" id="overview">
        <header className="topbar">
          <div className="mobile-brand">
            <span className="brand-mark" aria-hidden="true"><span /><span /><span /></span>
            <strong>solintel</strong>
          </div>
          <div className="breadcrumb">
            <span>Workspace</span>
            <span className="breadcrumb-slash">/</span>
            <strong>Overview</strong>
          </div>
          <div className="search-container">
            <label className="search-box">
              <Icon name="search" />
              <input
                aria-label="Search CoinGecko tokens"
                autoComplete="off"
                onChange={(event) => {
                  setQuery(event.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Search tokens..."
                type="search"
                value={query}
              />
              <kbd>⌘ K</kbd>
            </label>
            {query.trim().length >= 2 && (
              <div className="search-results" role="listbox" aria-label="Token search results">
                {searchLoading ? (
                  <div className="search-message"><span className="spinner" /> Searching CoinGecko…</div>
                ) : searchError ? (
                  <div className="search-message search-error">{searchError}</div>
                ) : searchResults.length === 0 ? (
                  <div className="search-message">No matching coins found.</div>
                ) : (
                  searchResults.map((token) => (
                    <button
                      className="search-result"
                      key={token.id}
                      onClick={() => {
                        setSelectedToken(token);
                        setQuery("");
                      }}
                      role="option"
                      type="button"
                    >
                      <TokenIcon image={token.image} symbol={token.symbol} size="small" />
                      <span className="search-result-name">
                        <strong>{token.name}</strong>
                        <small>{token.symbol}</small>
                      </span>
                      <span className="search-result-price">{formatCurrency(token.currentPrice)}</span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>
          <button className="avatar-button" type="button" aria-label="Account menu">
            <span>ST</span>
            <Icon name="chevron" />
          </button>
        </header>

        <div className="dashboard-body">
          <section className="welcome-row">
            <div>
              <div className="eyebrow welcome-eyebrow">SOLANA ECOSYSTEM <span /></div>
              <h1>Market overview</h1>
              <p>A clearer view of the Solana token ecosystem.</p>
            </div>
            <div className="market-controls">
              <div className={`snapshot-badge ${market ? "live-badge" : ""}`}>
                <span className="snapshot-dot" />
                <img
                  alt=""
                  aria-hidden="true"
                  className="coingecko-mark"
                  src="https://www.coingecko.com/favicon.ico"
                />
                {market ? "CoinGecko Pro · Live" : "Live data"}
              </div>
              <button
                className="refresh-button"
                disabled={refreshing || marketLoading}
                onClick={() => void loadMarket(true)}
                type="button"
              >
                <span className={refreshing ? "refresh-symbol spinning" : "refresh-symbol"}>↻</span>
                Refresh
              </button>
            </div>
          </section>

          {marketError && (
            <div className="market-alert" role="alert">
              <span>{marketError}</span>
              <button type="button" onClick={() => void loadMarket(true)}>Try again</button>
            </div>
          )}

          <div className="update-status" aria-live="polite">
            {lastSuccess
              ? `Last successful update ${formatTimestamp(lastSuccess)}`
              : marketLoading
                ? "Connecting to CoinGecko Pro…"
                : "No successful market data update yet"}
          </div>

          <section className="metrics-grid" aria-label="Solana market summary">
            <MetricCard
              change={solana?.marketCapChangePercentage24h}
              detail="24h market-cap change unavailable"
              index={0}
              label="Solana market cap"
              loading={marketLoading && market === null}
              value={formatCurrency(market?.solanaMarketCap ?? null, true)}
            />
            <MetricCard
              detail={
                market
                  ? `Combined across ${market.tokenCount} returned assets`
                  : "Combined 24h volume"
              }
              index={1}
              label="24h trading volume"
              loading={marketLoading && market === null}
              value={formatCurrency(market?.totalVolume24h ?? null, true)}
            />
            <MetricCard
              detail={market ? "Returned by CoinGecko" : "Tokens in returned dataset"}
              index={2}
              label="Tracked tokens"
              loading={marketLoading && market === null}
              value={market ? market.tokenCount.toLocaleString("en-US") : "—"}
            />
          </section>

          <div className="content-grid">
            <MarketChart
              coinId={chartToken?.id ?? "solana"}
              coinName={chartToken?.name ?? "Solana"}
              currentPrice={chartToken?.currentPrice ?? null}
              priceChange={chartToken?.priceChangePercentage24h ?? null}
            />
            <section className="panel movers-panel" aria-labelledby="movers-title">
              <div className="panel-heading">
                <div>
                  <div className="eyebrow">SOLANA ECOSYSTEM · 24H</div>
                  <h2 id="movers-title">Market movers</h2>
                </div>
                <button className="icon-button" aria-label="Refresh market movers" onClick={() => void loadMarket(true)} type="button">
                  <span className={refreshing ? "refresh-symbol spinning" : "refresh-symbol"}>↻</span>
                </button>
              </div>
              {marketLoading && !market ? (
                <div className="mover-loading"><span className="spinner" /> Loading movers…</div>
              ) : market ? (
                <div className="movers-list">
                  <MoverList
                    title="Top performers"
                    coins={market.topPerformers}
                    onSelect={setSelectedToken}
                  />
                  <MoverList
                    title="Worst performers"
                    coins={market.worstPerformers}
                    onSelect={setSelectedToken}
                  />
                </div>
              ) : (
                <div className="mover-empty">Market movers are unavailable until data loads.</div>
              )}
              <a className="text-link" href="#tokens">
                Explore tokens <Icon name="arrow" />
              </a>
            </section>
          </div>

          <section className="panel tokens-panel" id="tokens" aria-labelledby="tokens-title">
            <div className="panel-heading tokens-heading">
              <div>
                <div className="eyebrow">SOLANA ECOSYSTEM</div>
                <h2 id="tokens-title">Token watchlist</h2>
              </div>
              <span className="data-source-label">CoinGecko Pro market data</span>
            </div>
            <div className="table-scroll">
              <table className="token-table">
                <thead>
                  <tr>
                    <th>ASSET</th>
                    <th>PRICE</th>
                    <th>24H CHANGE</th>
                    <th>MARKET CAP</th>
                    <th>24H VOLUME</th>
                    <th aria-label="More information" />
                  </tr>
                </thead>
                <tbody>
                  {marketLoading && !market ? (
                    <tr><td className="empty-state" colSpan={6}><span className="spinner" /> Loading CoinGecko market data…</td></tr>
                  ) : visibleTokens.length > 0 ? (
                    visibleTokens.map((token) => (
                      <TokenRow key={token.id} onSelect={setSelectedToken} token={token} />
                    ))
                  ) : (
                    <tr>
                      <td className="empty-state" colSpan={6}>
                        {marketError ? "Token market data is unavailable." : "No tokens were returned for this dataset."}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="table-footer">
              <span>
                {market
                  ? `Showing ${(currentPage - 1) * TOKENS_PER_PAGE + 1}-${Math.min(
                      currentPage * TOKENS_PER_PAGE,
                      market.tokenCount,
                    )} of ${market.tokenCount} returned assets`
                  : "CoinGecko data unavailable"}
              </span>
              <div className="pagination" aria-label="Token table pagination">
                <button
                  disabled={currentPage === 1 || marketLoading}
                  onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                  type="button"
                >
                  Previous
                </button>
                <span aria-live="polite">
                  Page {market ? currentPage : 0} of {market ? totalPages : 0}
                </span>
                <button
                  disabled={currentPage === totalPages || marketLoading}
                  onClick={() =>
                    setCurrentPage((page) => Math.min(totalPages, page + 1))
                  }
                  type="button"
                >
                  Next
                </button>
              </div>
            </div>
          </section>

          <section className="bottom-grid">
            <div className="panel placeholder-panel" id="compare">
              <span className="placeholder-icon"><Icon name="compare" /></span>
              <div>
                <div className="eyebrow">COMING INTO FOCUS</div>
                <h2>Compare tokens</h2>
                <p>Compare price action and fundamentals across Solana assets.</p>
              </div>
              <span className="coming-soon">Coming soon</span>
            </div>
            <div className="panel data-note" id="about">
              <span className="note-icon">i</span>
              <div>
                <strong>Live market data · not investment advice</strong>
                <p>
                  Market figures and chart history are retrieved from CoinGecko Pro.
                  Solana Token Intelligence is an independent dashboard and is not an official CoinGecko product.
                </p>
              </div>
              <a
                aria-label="Visit CoinGecko"
                className="coingecko-attribution"
                href="https://www.coingecko.com/"
                rel="noreferrer"
                target="_blank"
              >
                <img
                  alt=""
                  aria-hidden="true"
                  src="https://www.coingecko.com/favicon.ico"
                />
                CoinGecko
                <Icon className="note-link-icon" name="external" />
              </a>
            </div>
          </section>

          <footer className="page-footer">
            <span>Solintel <span className="footer-separator">·</span> Research the Solana ecosystem</span>
            <span>Source: CoinGecko Pro <span className="footer-separator">·</span> USD</span>
          </footer>
        </div>
      </main>
      {selectedToken && (
        <TokenDetails token={selectedToken} onClose={() => setSelectedToken(null)} />
      )}
    </div>
  );
}
