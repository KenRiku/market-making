"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { StrategyConfig } from "@/lib/types";
import { Zap, Info } from "lucide-react";

const CATEGORIES = ["crypto", "politics", "economics", "sports", "weather", "entertainment"];

const categoryColors: Record<string, string> = {
  crypto: "border-orange-500/40",
  politics: "border-blue-500/40",
  economics: "border-green-500/40",
  sports: "border-purple-500/40",
  weather: "border-cyan-500/40",
  entertainment: "border-pink-500/40",
};

const categoryActiveColors: Record<string, string> = {
  crypto: "bg-orange-500/10 border-orange-500/60 text-orange-300",
  politics: "bg-blue-500/10 border-blue-500/60 text-blue-300",
  economics: "bg-green-500/10 border-green-500/60 text-green-300",
  sports: "bg-purple-500/10 border-purple-500/60 text-purple-300",
  weather: "bg-cyan-500/10 border-cyan-500/60 text-cyan-300",
  entertainment: "bg-pink-500/10 border-pink-500/60 text-pink-300",
};

const DEFAULT_CONFIG: StrategyConfig = {
  baseSpreadCents: 4,
  maxPositionPerMarket: 200,
  riskTolerance: "moderate",
  categories: ["crypto", "politics", "economics"],
  volatilityAdaptive: true,
};

export default function StrategyPage() {
  const router = useRouter();
  const [config, setConfig] = useState<StrategyConfig>(DEFAULT_CONFIG);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem("strategyConfig");
    if (stored) setConfig(JSON.parse(stored));
  }, []);

  function toggleCategory(cat: string) {
    setConfig((c) => ({
      ...c,
      categories: c.categories.includes(cat)
        ? c.categories.filter((x) => x !== cat)
        : [...c.categories, cat],
    }));
  }

  function saveAndRun() {
    localStorage.setItem("strategyConfig", JSON.stringify(config));
    localStorage.removeItem("lastBacktestResult");
    setSaved(true);
    setTimeout(() => router.push("/backtest"), 500);
  }

  const estimatedMarketsQuoted = config.categories.length * 6;

  return (
    <div className="space-y-8 max-w-2xl">
      <div>
        <h1 className="text-3xl font-bold">Strategy Configurator</h1>
        <p className="text-muted-foreground mt-1">Tune your market-making parameters before running a backtest</p>
      </div>

      {/* Spread Width */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Base Spread Width</CardTitle>
          <CardDescription>
            Wider spreads = safer but fewer fills. Narrower = more fills but more risk.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Spread</span>
            <span className="text-2xl font-bold font-mono text-primary">{config.baseSpreadCents}¢</span>
          </div>
          <Slider
            value={[config.baseSpreadCents]}
            onValueChange={([v]) => setConfig((c) => ({ ...c, baseSpreadCents: v }))}
            min={1}
            max={15}
            step={1}
          />
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>1¢ (tight)</span>
            <span>15¢ (wide)</span>
          </div>
        </CardContent>
      </Card>

      {/* Max Position */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Max Position Per Market</CardTitle>
          <CardDescription>Maximum capital to deploy in a single market at any time.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Max position</span>
            <span className="text-2xl font-bold font-mono text-primary">${config.maxPositionPerMarket}</span>
          </div>
          <Slider
            value={[config.maxPositionPerMarket]}
            onValueChange={([v]) => setConfig((c) => ({ ...c, maxPositionPerMarket: v }))}
            min={10}
            max={1000}
            step={10}
          />
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>$10 (small)</span>
            <span>$1,000 (large)</span>
          </div>
        </CardContent>
      </Card>

      {/* Risk Tolerance */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Risk Tolerance</CardTitle>
          <CardDescription>Controls position sizing and aggressiveness of quoting.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-3">
            {(["conservative", "moderate", "aggressive"] as const).map((level) => (
              <button
                key={level}
                onClick={() => setConfig((c) => ({ ...c, riskTolerance: level }))}
                className={`p-3 rounded-md border text-sm font-medium capitalize transition-all ${
                  config.riskTolerance === level
                    ? "bg-primary/10 border-primary text-primary"
                    : "border-border text-muted-foreground hover:border-border/80 hover:text-foreground"
                }`}
              >
                {level === "conservative" ? "Shield" : level === "moderate" ? "Balance" : "Rocket"} {level}
              </button>
            ))}
          </div>
          <p className="text-xs text-muted-foreground mt-3 flex gap-1">
            <Info className="h-3 w-3 mt-0.5 shrink-0" />
            {config.riskTolerance === "conservative"
              ? "50% position sizing — prioritizes capital preservation"
              : config.riskTolerance === "aggressive"
              ? "150% position sizing — maximizes spread capture potential"
              : "100% position sizing — balanced approach"}
          </p>
        </CardContent>
      </Card>

      {/* Categories */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Market Categories</CardTitle>
          <CardDescription>Select which prediction market categories to quote.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {CATEGORIES.map((cat) => {
              const active = config.categories.includes(cat);
              return (
                <button
                  key={cat}
                  onClick={() => toggleCategory(cat)}
                  className={`px-3 py-2 rounded-md border text-sm font-medium capitalize transition-all ${
                    active
                      ? `${categoryActiveColors[cat]} border`
                      : `${categoryColors[cat]} border text-muted-foreground hover:text-foreground`
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
          <p className="text-xs text-muted-foreground">
            ~{estimatedMarketsQuoted} markets will be quoted
          </p>
        </CardContent>
      </Card>

      {/* Volatility Adaptive */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Volatility-Adaptive Spreads</CardTitle>
          <CardDescription>
            Automatically widen spreads during fast-moving markets to reduce adverse selection risk.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">
                {config.volatilityAdaptive ? "Enabled" : "Disabled"}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {config.volatilityAdaptive
                  ? "Spreads widen automatically on volatile days"
                  : "Fixed spread regardless of market movement"}
              </p>
            </div>
            <Switch
              checked={config.volatilityAdaptive}
              onCheckedChange={(v) => setConfig((c) => ({ ...c, volatilityAdaptive: v }))}
            />
          </div>
        </CardContent>
      </Card>

      {/* Run Backtest CTA */}
      <div className="flex gap-3">
        <Button onClick={saveAndRun} className="flex-1" size="lg" disabled={saved || config.categories.length === 0}>
          <Zap className="mr-2 h-4 w-4" />
          {saved ? "Launching backtest..." : "Save & Run Backtest"}
        </Button>
        <Button
          variant="outline"
          size="lg"
          onClick={() => {
            setConfig(DEFAULT_CONFIG);
            localStorage.removeItem("strategyConfig");
          }}
        >
          Reset
        </Button>
      </div>
      {config.categories.length === 0 && (
        <p className="text-sm text-destructive">Select at least one category to run a backtest.</p>
      )}
    </div>
  );
}
