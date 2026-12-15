"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { fetchJson } from "@/lib/client-api";
import {
  formatCurrency,
  formatPercentage,
  type ChartPoint,
  type ChartHistory,
} from "@/lib/market-data";

const ranges = [
  { label: "24H", days: "1" },
  { label: "7D", days: "7" },
  { label: "30D", days: "30" },
] as const;

type ChartResponse = ChartHistory;

export default function MarketChart({
  coinId = "solana",
  coinName = "Solana",
  currentPrice,
  priceChange,
  initialRange = "1",
  onHistoryData,
  compact = false,
}: {
  coinId?: string;
  coinName?: string;
  currentPrice: number | null;
  priceChange: number | null;
  initialRange?: "1" | "7" | "30";
  onHistoryData?: (history: ChartHistory | null) => void;
  compact?: boolean;
}) {
  const [range, setRange] = useState<(typeof ranges)[number]>(
    () => ranges.find((item) => item.days === initialRange) ?? ranges[0],
  );
  const [points, setPoints] = useState<ChartPoint[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const gradientId = `marketFill${useId().replace(/:/g, "")}`;
  const requestSequence = useRef(0);

  useEffect(() => {
    const controller = new AbortController();
    const requestId = ++requestSequence.current;
    setLoading(true);
    setError(null);
    setPoints(null);
    onHistoryData?.(null);

    fetchJson<ChartResponse>(
      `/api/coins/${encodeURIComponent(coinId)}/chart?days=${range.days}`,
      controller.signal,
    )
      .then((response) => {
        if (controller.signal.aborted || requestId !== requestSequence.current) return;
        setPoints(response.prices);
        onHistoryData?.(response);
      })
      .catch((requestError: unknown) => {
        if (controller.signal.aborted || requestId !== requestSequence.current) return;
        setError(
          requestError instanceof Error
            ? requestError.message
            : `Could not load ${coinName} price history.`,
        );
        setPoints(null);
        onHistoryData?.(null);
      })
      .finally(() => {
        if (!controller.signal.aborted && requestId === requestSequence.current) {
          setLoading(false);
        }
      });

    return () => {
      controller.abort();
    };
  }, [coinId, onHistoryData, range]);

  const chartData =
    points?.map((point) => ({
      ...point,
      time: new Intl.DateTimeFormat("en-US", {
        month: range.days === "1" ? undefined : "short",
        day: range.days === "1" ? undefined : "numeric",
        hour: range.days === "1" ? "2-digit" : undefined,
        minute: range.days === "1" ? "2-digit" : undefined,
        timeZone: "UTC",
      }).format(new Date(point.timestamp)),
    })) ?? [];

  return (
    <section className={`panel chart-panel${compact ? " compact-chart-panel" : ""}`} aria-labelledby={`chart-title-${coinId}`}>
      <div className="panel-heading chart-heading">
        <div>
          <div className="eyebrow">{compact ? "TOKEN HISTORY" : "MARKET PERFORMANCE"}</div>
          <h2 id={`chart-title-${coinId}`}>{coinName} price</h2>
        </div>
        <div className="range-switch" aria-label="Chart time range">
          {ranges.map((item) => (
            <button
              aria-pressed={range.days === item.days}
              className={range.days === item.days ? "selected" : ""}
              key={item.days}
              onClick={() => setRange(item)}
              type="button"
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>
      <div className="chart-price-line">
        <strong>{formatCurrency(currentPrice)}</strong>
        <span
          className={
            priceChange === null
              ? "neutral-pill"
              : priceChange >= 0
                ? "positive-pill"
                : "negative-pill"
          }
        >
          {formatPercentage(priceChange)}
        </span>
        <span className="chart-range-caption">24h change</span>
      </div>
      <div className="chart-wrap" aria-live="polite">
        {loading ? (
          <div className="chart-message"><span className="spinner" /> Loading {coinName} price history…</div>
        ) : error ? (
          <div className="chart-message chart-error">{error}</div>
        ) : chartData.length === 0 ? (
          <div className="chart-message">Historical prices are unavailable.</div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, right: 4, left: -18, bottom: 0 }}>
              <defs>
                <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor="#9b83ff" stopOpacity={0.28} />
                  <stop offset="100%" stopColor="#9b83ff" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#242633" strokeDasharray="3 5" vertical={false} />
              <XAxis
                axisLine={false}
                dataKey="time"
                tick={{ fill: "#777987", fontSize: 11 }}
                tickLine={false}
                tickMargin={12}
                minTickGap={30}
              />
              <YAxis
                axisLine={false}
                domain={["auto", "auto"]}
                tick={{ fill: "#777987", fontSize: 11 }}
                tickFormatter={(value: number) => formatCurrency(value)}
                tickLine={false}
                tickMargin={8}
                width={64}
              />
              <Tooltip
                contentStyle={{
                  background: "#171821",
                  border: "1px solid #30313d",
                  borderRadius: 10,
                  color: "#f6f5fb",
                  fontSize: 12,
                }}
                formatter={(value) => [formatCurrency(Number(value)), coinName]}
                labelStyle={{ color: "#a6a7b3", marginBottom: 4 }}
              />
              <Area
                activeDot={{ r: 4, fill: "#b2a1ff", stroke: "#171821", strokeWidth: 2 }}
                dataKey="price"
                fill={`url(#${gradientId})`}
                name={coinName}
                stroke="#a48dff"
                strokeWidth={2.2}
                type="monotone"
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
      <div className="chart-disclaimer">
        {error ? "Live chart data unavailable" : `CoinGecko market history · ${range.label}`}
      </div>
    </section>
  );
}
