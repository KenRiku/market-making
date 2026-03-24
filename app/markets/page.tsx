"use client";
import { useEffect, useState } from "react";
import { Market, AIFairValue } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Search, TrendingUp, Bot, X } from "lucide-react";

const CATEGORIES = ["all", "crypto", "politics", "economics", "sports", "weather", "entertainment"];

const categoryColors: Record<string, string> = {
  crypto: "bg-orange-500/10 text-orange-400 border-orange-500/20",
  politics: "bg-blue-500/10 text-blue-400 border-blue-500/20",
  economics: "bg-green-500/10 text-green-400 border-green-500/20",
  sports: "bg-purple-500/10 text-purple-400 border-purple-500/20",
  weather: "bg-cyan-500/10 text-cyan-400 border-cyan-500/20",
  entertainment: "bg-pink-500/10 text-pink-400 border-pink-500/20",
};

export default function MarketsPage() {
  const [markets, setMarkets] = useState<Market[]>([]);
  const [category, setCategory] = useState("all");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Market | null>(null);
  const [fairValue, setFairValue] = useState<AIFairValue | null>(null);
  const [loadingFV, setLoadingFV] = useState(false);

  useEffect(() => {
    fetch("/api/markets").then((r) => r.json()).then(setMarkets);
  }, []);

  const filtered = markets.filter((m) => {
    const matchCat = category === "all" || m.category === category;
    const matchSearch = m.title.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  async function fetchFairValue(market: Market) {
    setSelected(market);
    setFairValue(null);
    setLoadingFV(true);
    try {
      const res = await fetch("/api/fair-value", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ marketId: market.id, marketTitle: market.title, marketDescription: market.description }),
      });
      const data = await res.json();
      setFairValue(data);
    } finally {
      setLoadingFV(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Market Browser</h1>
        <p className="text-muted-foreground mt-1">Browse and analyze prediction markets</p>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            className="w-full pl-9 pr-4 py-2 bg-secondary border border-border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            placeholder="Search markets..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize transition-colors ${
                category === cat
                  ? "bg-primary text-primary-foreground"
                  : "bg-secondary text-muted-foreground hover:text-foreground"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="flex gap-6">
        {/* Market Table */}
        <div className="flex-1 space-y-2">
          <div className="text-sm text-muted-foreground mb-3">{filtered.length} markets found</div>
          {filtered.map((market) => (
            <Card
              key={market.id}
              onClick={() => fetchFairValue(market)}
              className={`cursor-pointer transition-all hover:border-primary/40 ${
                selected?.id === market.id ? "border-primary/60 bg-primary/5" : ""
              }`}
            >
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm leading-snug">{market.title}</p>
                    <div className="flex items-center gap-3 mt-2">
                      <span className={`text-xs px-2 py-0.5 rounded-full border capitalize ${categoryColors[market.category] || ""}`}>
                        {market.category}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        Vol: ${(market.volume24h / 1000).toFixed(1)}K
                      </span>
                      <span className="text-xs text-muted-foreground">
                        Exp: {market.expirationDate}
                      </span>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-sm font-mono">
                      <span className="text-green-400">{(market.currentYesBid * 100).toFixed(0)}¢</span>
                      <span className="text-muted-foreground mx-1">/</span>
                      <span className="text-red-400">{(market.currentYesAsk * 100).toFixed(0)}¢</span>
                    </div>
                    <div className="text-xs text-muted-foreground mt-0.5">bid / ask</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Side Panel */}
        {selected && (
          <div className="w-80 shrink-0">
            <Card className="sticky top-0">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <CardTitle className="text-sm font-semibold leading-snug pr-2">{selected.title}</CardTitle>
                  <button onClick={() => setSelected(null)} className="text-muted-foreground hover:text-foreground">
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Market Stats */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-secondary rounded-md p-3">
                    <div className="text-xs text-muted-foreground">Yes Bid</div>
                    <div className="text-lg font-mono font-bold text-green-400">
                      {(selected.currentYesBid * 100).toFixed(0)}¢
                    </div>
                  </div>
                  <div className="bg-secondary rounded-md p-3">
                    <div className="text-xs text-muted-foreground">Yes Ask</div>
                    <div className="text-lg font-mono font-bold text-red-400">
                      {(selected.currentYesAsk * 100).toFixed(0)}¢
                    </div>
                  </div>
                  <div className="bg-secondary rounded-md p-3">
                    <div className="text-xs text-muted-foreground">Spread</div>
                    <div className="text-lg font-mono font-bold">
                      {((selected.currentYesAsk - selected.currentYesBid) * 100).toFixed(0)}¢
                    </div>
                  </div>
                  <div className="bg-secondary rounded-md p-3">
                    <div className="text-xs text-muted-foreground">24h Volume</div>
                    <div className="text-lg font-mono font-bold">
                      ${(selected.volume24h / 1000).toFixed(1)}K
                    </div>
                  </div>
                </div>

                {/* AI Fair Value */}
                <div className="border border-border rounded-md p-3 space-y-2">
                  <div className="flex items-center gap-2 text-sm font-medium">
                    <Bot className="h-4 w-4 text-primary" />
                    AI Fair Value Estimate
                  </div>
                  {loadingFV ? (
                    <div className="text-sm text-muted-foreground animate-pulse">Analyzing market...</div>
                  ) : fairValue ? (
                    <>
                      <div className="flex items-end gap-2">
                        <span className="text-3xl font-bold text-primary">
                          {(fairValue.estimatedProbability * 100).toFixed(0)}%
                        </span>
                        <span className="text-sm text-muted-foreground mb-1">probability</span>
                      </div>
                      {/* Probability bar */}
                      <div className="h-2 bg-secondary rounded-full overflow-hidden">
                        <div
                          className="h-full bg-primary rounded-full transition-all"
                          style={{ width: `${fairValue.estimatedProbability * 100}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>Confidence: <span className="capitalize text-foreground">{fairValue.confidence}</span></span>
                        <span>
                          {fairValue.estimatedProbability > (selected.currentYesAsk) + 0.03
                            ? "Underpriced"
                            : fairValue.estimatedProbability < (selected.currentYesBid) - 0.03
                            ? "Overpriced"
                            : "Fairly priced"}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground leading-relaxed">{fairValue.reasoning}</p>
                    </>
                  ) : null}
                </div>

                <Button
                  className="w-full"
                  size="sm"
                  onClick={() => fetchFairValue(selected)}
                  disabled={loadingFV}
                >
                  <TrendingUp className="mr-2 h-3 w-3" />
                  {loadingFV ? "Analyzing..." : "Get AI Estimate"}
                </Button>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
