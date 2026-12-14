"use client";

import { useEffect, useState } from "react";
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
} from "@/lib/market-data";

const ranges = [
  { label: "24H", days: "1" },
  { label: "7D", days: "7" },
  { label: "30D", days: "30" },
] as const;

type ChartResponse = { prices: ChartPoint[] };

export default function MarketChart({
  currentPrice,
  priceChange,
}: {
  currentPrice: number | null;
  priceChange: number | null;
}) {
  const [range, setRange] = useState<(typeof ranges)[number]>(ranges[0]);
  const [points, setPoints] = useState<ChartPoint[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    fetchJson<ChartResponse>(`/api/coins/solana/chart?days=${range.days}`, controller.signal)
      .then((response) => setPoints(response.prices))
      .catch((requestError: unknown) => {
        if (controller.signal.aborted) return;
        setError(
          requestError instanceof Error
            ? requestError.message
            : "Could not load SOL price history.",
        );
        setPoints(null);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [range]);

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
    <section className="panel chart-panel" aria-labelledby="chart-title">
      <div className="panel-heading chart-heading">
        <div>
          <div className="eyebrow">MARKET PERFORMANCE</div>
          <h2 id="chart-title">Solana price</h2>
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
          <div className="chart-message"><span className="spinner" /> Loading price history…</div>
        ) : error ? (
          <div className="chart-message chart-error">{error}</div>
        ) : chartData.length === 0 ? (
          <div className="chart-message">Historical prices are unavailable.</div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, right: 4, left: -18, bottom: 0 }}>
              <defs>
                <linearGradient id="solanaFill" x1="0" x2="0" y1="0" y2="1">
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
                formatter={(value) => [formatCurrency(Number(value)), "SOL"]}
                labelStyle={{ color: "#a6a7b3", marginBottom: 4 }}
              />
              <Area
                activeDot={{ r: 4, fill: "#b2a1ff", stroke: "#171821", strokeWidth: 2 }}
                dataKey="price"
                fill="url(#solanaFill)"
                name="SOL"
                stroke="#a48dff"
                strokeWidth={2.2}
                type="monotone"
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
      <div className="chart-disclaimer">
        {error ? "Live chart data unavailable" : `Live CoinGecko history · ${range.label}`}
      </div>
    </section>
  );
}
