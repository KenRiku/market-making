"use client";
import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { TrendingUp, DollarSign, BarChart2, Percent, ArrowRight, Zap } from "lucide-react";
import { LineChart, Line, ResponsiveContainer, Tooltip, XAxis } from "recharts";
import Link from "next/link";
import { BacktestResult } from "@/lib/types";

const DEFAULT_CONFIG = {
  baseSpreadCents: 4,
  maxPositionPerMarket: 200,
  riskTolerance: "moderate" as const,
  categories: ["crypto", "politics", "economics", "sports", "weather", "entertainment"],
  volatilityAdaptive: true,
};

export default function DashboardPage() {
  const [result, setResult] = useState<BacktestResult | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const saved = localStorage.getItem("lastBacktestResult");
    if (saved) {
      setResult(JSON.parse(saved));
      setLoading(false);
      return;
    }
    // Run a default backtest
    fetch("/api/backtest", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(DEFAULT_CONFIG),
    })
      .then((r) => r.json())
      .then((data) => {
        setResult(data);
        localStorage.setItem("lastBacktestResult", JSON.stringify(data));
      })
      .finally(() => setLoading(false));
  }, []);

  const sparkData = result?.dailyPnL.slice(-30) || [];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Dashboard</h1>
        <p className="text-muted-foreground mt-1">AI-powered market-making strategy overview</p>
      </div>

      {/* Status Banner */}
      <div className="flex items-center gap-3 p-4 rounded-lg bg-primary/5 border border-primary/20">
        <div className="flex items-center gap-2">
          <div className="h-2.5 w-2.5 rounded-full bg-primary animate-pulse" />
          <span className="text-sm font-medium text-primary">Simulation Mode Active</span>
        </div>
        <span className="text-sm text-muted-foreground">—</span>
        <span className="text-sm text-muted-foreground">
          Backtesting against 90 days of synthetic historical data
        </span>
        <Link href="/strategy" className="ml-auto">
          <Button variant="outline" size="sm">
            Configure Strategy <ArrowRight className="ml-1 h-3 w-3" />
          </Button>
        </Link>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <MetricCard
          title="Total Sim. P&L"
          value={loading ? "—" : `$${result?.totalPnL?.toFixed(2) ?? "0.00"}`}
          subtitle="90-day simulation"
          icon={<DollarSign className="h-5 w-5" />}
          positive={result ? result.totalPnL > 0 : null}
        />
        <MetricCard
          title="Sharpe Ratio"
          value={loading ? "—" : (result?.sharpeRatio?.toFixed(2) ?? "0.00")}
          subtitle="Annualized (simulated)"
          icon={<TrendingUp className="h-5 w-5" />}
          positive={result ? result.sharpeRatio > 1 : null}
        />
        <MetricCard
          title="Markets Quoted"
          value={loading ? "—" : String(result?.config?.categories?.length ? "30+" : "0")}
          subtitle="Across all categories"
          icon={<BarChart2 className="h-5 w-5" />}
        />
        <MetricCard
          title="Win Rate"
          value={loading ? "—" : `${((result?.winRate ?? 0) * 100).toFixed(1)}%`}
          subtitle={`${result?.totalTrades ?? 0} total trades`}
          icon={<Percent className="h-5 w-5" />}
          positive={result ? result.winRate > 0.5 : null}
        />
      </div>

      {/* P&L Chart */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5 text-primary" />
            Cumulative P&L (Last 30 Days)
          </CardTitle>
          <CardDescription>Simulated performance with default strategy parameters</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="h-48 flex items-center justify-center text-muted-foreground">
              Running simulation...
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={sparkData}>
                <XAxis dataKey="date" hide />
                <Tooltip
                  contentStyle={{ background: "hsl(222 47% 8%)", border: "1px solid hsl(217 33% 17%)", borderRadius: 8 }}
                  labelStyle={{ color: "hsl(210 40% 98%)" }}
                  formatter={(val) => [`$${Number(val).toFixed(2)}`, "Cum. P&L"]}
                />
                <Line
                  type="monotone"
                  dataKey="cumulativePnl"
                  stroke="hsl(142 71% 45%)"
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link href="/markets">
          <Card className="hover:border-primary/50 transition-colors cursor-pointer">
            <CardContent className="p-6 flex items-center gap-4">
              <BarChart2 className="h-8 w-8 text-primary" />
              <div>
                <p className="font-semibold">Browse Markets</p>
                <p className="text-sm text-muted-foreground">Explore 30+ prediction markets</p>
              </div>
            </CardContent>
          </Card>
        </Link>
        <Link href="/strategy">
          <Card className="hover:border-primary/50 transition-colors cursor-pointer">
            <CardContent className="p-6 flex items-center gap-4">
              <TrendingUp className="h-8 w-8 text-primary" />
              <div>
                <p className="font-semibold">Configure Strategy</p>
                <p className="text-sm text-muted-foreground">Tune spread and risk parameters</p>
              </div>
            </CardContent>
          </Card>
        </Link>
        <Link href="/backtest">
          <Card className="hover:border-primary/50 transition-colors cursor-pointer">
            <CardContent className="p-6 flex items-center gap-4">
              <Zap className="h-8 w-8 text-primary" />
              <div>
                <p className="font-semibold">Run Backtest</p>
                <p className="text-sm text-muted-foreground">Simulate against historical data</p>
              </div>
            </CardContent>
          </Card>
        </Link>
      </div>
    </div>
  );
}

function MetricCard({
  title,
  value,
  subtitle,
  icon,
  positive,
}: {
  title: string;
  value: string;
  subtitle: string;
  icon: React.ReactNode;
  positive?: boolean | null;
}) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardDescription>{title}</CardDescription>
          <div className={positive === true ? "text-primary" : positive === false ? "text-destructive" : "text-muted-foreground"}>
            {icon}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className={`text-3xl font-bold ${positive === true ? "text-primary" : positive === false ? "text-red-400" : "text-foreground"}`}>
          {value}
        </div>
        <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>
      </CardContent>
    </Card>
  );
}
