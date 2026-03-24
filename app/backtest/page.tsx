"use client";
import { useState, useEffect, Suspense } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BacktestResult, StrategyConfig, Trade } from "@/lib/types";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine,
} from "recharts";
import { TrendingUp, TrendingDown, Zap, RefreshCw } from "lucide-react";
import Link from "next/link";

const DEFAULT_CONFIG: StrategyConfig = {
  baseSpreadCents: 4,
  maxPositionPerMarket: 200,
  riskTolerance: "moderate",
  categories: ["crypto", "politics", "economics", "sports", "weather", "entertainment"],
  volatilityAdaptive: true,
};

function BacktestContent() {
  const [result, setResult] = useState<BacktestResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [config, setConfig] = useState<StrategyConfig>(DEFAULT_CONFIG);

  useEffect(() => {
    const stored = localStorage.getItem("strategyConfig");
    if (stored) setConfig(JSON.parse(stored));

    const savedResult = localStorage.getItem("lastBacktestResult");
    if (savedResult) {
      setResult(JSON.parse(savedResult));
    }
  }, []);

  async function runBacktest() {
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch("/api/backtest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      });
      const data = await res.json();
      setResult(data);
      localStorage.setItem("lastBacktestResult", JSON.stringify(data));
    } finally {
      setLoading(false);
    }
  }

  const isPositive = (result?.totalPnL ?? 0) >= 0;

  return (
    <div className="space-y-8">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-bold">Backtest Results</h1>
          <p className="text-muted-foreground mt-1">Simulate your strategy against 90 days of historical data</p>
        </div>
        <div className="flex gap-2">
          <Link href="/strategy">
            <Button variant="outline" size="sm">Edit Strategy</Button>
          </Link>
          <Button onClick={runBacktest} disabled={loading} size="sm">
            <RefreshCw className={`mr-2 h-3 w-3 ${loading ? "animate-spin" : ""}`} />
            {loading ? "Running..." : "Run Backtest"}
          </Button>
        </div>
      </div>

      {/* Config Summary */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap gap-3 items-center text-sm">
            <span className="text-muted-foreground">Strategy:</span>
            <Badge variant="outline">{config.baseSpreadCents}¢ spread</Badge>
            <Badge variant="outline">${config.maxPositionPerMarket} max position</Badge>
            <Badge variant="outline" className="capitalize">{config.riskTolerance} risk</Badge>
            {config.volatilityAdaptive && <Badge variant="outline">Adaptive spreads</Badge>}
            {config.categories.map((c) => (
              <Badge key={c} variant="secondary" className="capitalize">{c}</Badge>
            ))}
          </div>
        </CardContent>
      </Card>

      {!result && !loading && (
        <Card>
          <CardContent className="py-16 flex flex-col items-center gap-4">
            <Zap className="h-12 w-12 text-muted-foreground" />
            <p className="text-muted-foreground">No backtest results yet. Click &quot;Run Backtest&quot; to simulate your strategy.</p>
            <Button onClick={runBacktest}>
              <Zap className="mr-2 h-4 w-4" /> Run Backtest
            </Button>
          </CardContent>
        </Card>
      )}

      {loading && (
        <Card>
          <CardContent className="py-16 flex flex-col items-center gap-4">
            <RefreshCw className="h-12 w-12 text-primary animate-spin" />
            <p className="text-muted-foreground">Running simulation across {config.categories.length * 6}+ markets...</p>
          </CardContent>
        </Card>
      )}

      {result && (
        <>
          {/* Metrics Row */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            <MetricCard
              label="Total P&L"
              value={`${result.totalPnL >= 0 ? "+" : ""}$${result.totalPnL.toFixed(2)}`}
              positive={result.totalPnL >= 0}
            />
            <MetricCard
              label="Sharpe Ratio"
              value={result.sharpeRatio.toFixed(2)}
              positive={result.sharpeRatio > 1}
            />
            <MetricCard
              label="Max Drawdown"
              value={`-$${result.maxDrawdown.toFixed(2)}`}
              positive={false}
            />
            <MetricCard
              label="Win Rate"
              value={`${(result.winRate * 100).toFixed(1)}%`}
              positive={result.winRate > 0.5}
            />
            <MetricCard
              label="Total Trades"
              value={String(result.totalTrades)}
              positive={null}
            />
          </div>

          {/* P&L Chart */}
          <Card>
            <CardHeader>
              <CardTitle>Cumulative P&L</CardTitle>
              <CardDescription>90-day simulated performance</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={result.dailyPnL}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(217 33% 17%)" />
                  <XAxis
                    dataKey="date"
                    tick={{ fill: "hsl(215 20% 65%)", fontSize: 11 }}
                    tickFormatter={(v) => v.slice(5)}
                    interval={13}
                  />
                  <YAxis
                    tick={{ fill: "hsl(215 20% 65%)", fontSize: 11 }}
                    tickFormatter={(v) => `$${v.toFixed(0)}`}
                  />
                  <Tooltip
                    contentStyle={{
                      background: "hsl(222 47% 8%)",
                      border: "1px solid hsl(217 33% 17%)",
                      borderRadius: 8,
                    }}
                    labelStyle={{ color: "hsl(210 40% 98%)" }}
                    formatter={(val) => [`$${Number(val).toFixed(2)}`, "Cum. P&L"]}
                  />
                  <ReferenceLine y={0} stroke="hsl(215 20% 65%)" strokeDasharray="4 4" />
                  <Line
                    type="monotone"
                    dataKey="cumulativePnl"
                    stroke={isPositive ? "hsl(142 71% 45%)" : "hsl(0 72% 51%)"}
                    strokeWidth={2}
                    dot={false}
                    activeDot={{ r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Trade Log */}
          <Card>
            <CardHeader>
              <CardTitle>Trade Log</CardTitle>
              <CardDescription>Most recent {Math.min(result.trades.length, 50)} trades</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border text-muted-foreground text-xs">
                      <th className="text-left pb-2 pr-4">Timestamp</th>
                      <th className="text-left pb-2 pr-4">Market</th>
                      <th className="text-left pb-2 pr-4">Side</th>
                      <th className="text-right pb-2 pr-4">Price</th>
                      <th className="text-right pb-2 pr-4">Qty</th>
                      <th className="text-right pb-2">P&L</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.trades.slice(0, 50).map((trade: Trade) => (
                      <tr key={trade.id} className="border-b border-border/50 hover:bg-secondary/30">
                        <td className="py-2 pr-4 text-xs text-muted-foreground whitespace-nowrap">
                          {trade.timestamp.slice(0, 10)}
                        </td>
                        <td className="py-2 pr-4 max-w-xs">
                          <span className="truncate block text-xs">{trade.marketTitle}</span>
                        </td>
                        <td className="py-2 pr-4">
                          <span className={`flex items-center gap-1 text-xs font-medium ${trade.side === "buy" ? "text-green-400" : "text-red-400"}`}>
                            {trade.side === "buy" ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                            {trade.side}
                          </span>
                        </td>
                        <td className="py-2 pr-4 text-right font-mono text-xs">
                          {(trade.price * 100).toFixed(1)}¢
                        </td>
                        <td className="py-2 pr-4 text-right font-mono text-xs">{trade.quantity}</td>
                        <td className={`py-2 text-right font-mono text-xs ${trade.pnl > 0 ? "text-green-400" : trade.pnl < 0 ? "text-red-400" : "text-muted-foreground"}`}>
                          {trade.pnl > 0 ? "+" : ""}{trade.pnl.toFixed(4)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

function MetricCard({ label, value, positive }: { label: string; value: string; positive: boolean | null }) {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="text-xs text-muted-foreground mb-1">{label}</div>
        <div className={`text-xl font-bold font-mono ${positive === true ? "text-green-400" : positive === false ? "text-red-400" : "text-foreground"}`}>
          {value}
        </div>
      </CardContent>
    </Card>
  );
}

export default function BacktestPage() {
  return (
    <Suspense>
      <BacktestContent />
    </Suspense>
  );
}
