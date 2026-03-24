import { Market, StrategyConfig, BacktestResult, Trade, DailyPnL } from "./types";
import { generateHistoricalPrices } from "./historical-data";
import marketsData from "../data/markets.json";

const markets = marketsData as Market[];

export function runBacktest(config: StrategyConfig): BacktestResult {
  const filteredMarkets = markets.filter(
    (m) => config.categories.includes(m.category) && m.status === "open"
  );

  const spread = config.baseSpreadCents / 100;
  const halfSpread = spread / 2;
  const maxPosition = config.maxPositionPerMarket;

  // Risk multipliers
  const riskMultiplier =
    config.riskTolerance === "conservative"
      ? 0.5
      : config.riskTolerance === "aggressive"
      ? 1.5
      : 1.0;

  const allTrades: Trade[] = [];
  const dailyPnlMap: Map<string, number> = new Map();

  for (const market of filteredMarkets) {
    const midprice = (market.currentYesBid + market.currentYesAsk) / 2;
    const history = generateHistoricalPrices(market.id, midprice, 90);

    let position = 0; // net YES contracts held
    let cash = 0;

    for (let i = 1; i < history.length; i++) {
      const prev = history[i - 1];
      const curr = history[i];
      const date = curr.date;

      // Adaptive spread based on volatility
      const priceMove = Math.abs(curr.midprice - prev.midprice);
      const adaptiveSpread =
        config.volatilityAdaptive
          ? halfSpread * (1 + priceMove * 20)
          : halfSpread;

      const myBid = Math.max(0.01, curr.midprice - adaptiveSpread);
      const myAsk = Math.min(0.99, curr.midprice + adaptiveSpread);

      // Simulate fills: if price moved through our quotes, we get filled
      const maxQty = Math.floor((maxPosition * riskMultiplier) / curr.midprice);

      // Buy fill: price dropped to our bid
      if (curr.midprice <= myBid + 0.005 && position < maxQty) {
        const qty = Math.max(1, Math.floor(maxQty * 0.3 * (0.5 + Math.random() * 0.5)));
        const fillQty = Math.min(qty, maxQty - position);
        if (fillQty > 0) {
          position += fillQty;
          cash -= myBid * fillQty;
          allTrades.push({
            id: `${market.id}-buy-${i}`,
            marketId: market.id,
            marketTitle: market.title,
            side: "buy",
            price: myBid,
            quantity: fillQty,
            pnl: 0, // computed on close
            timestamp: date + "T10:00:00Z",
          });
        }
      }

      // Sell fill: price rose to our ask
      if (curr.midprice >= myAsk - 0.005 && position > -maxQty) {
        const qty = Math.max(1, Math.floor(maxQty * 0.3 * (0.5 + Math.random() * 0.5)));
        const fillQty = Math.min(qty, maxQty + position);
        if (fillQty > 0) {
          position -= fillQty;
          cash += myAsk * fillQty;
          allTrades.push({
            id: `${market.id}-sell-${i}`,
            marketId: market.id,
            marketTitle: market.title,
            side: "sell",
            price: myAsk,
            quantity: fillQty,
            pnl: adaptiveSpread * fillQty,
            timestamp: date + "T14:00:00Z",
          });

          // Record P&L on spread capture
          const existing = dailyPnlMap.get(date) || 0;
          dailyPnlMap.set(date, existing + adaptiveSpread * fillQty);
        }
      }
    }

    // Mark-to-market remaining position
    const finalPrice = history[history.length - 1].midprice;
    if (position !== 0) {
      const mtmPnl = position * finalPrice + cash;
      const lastDate = history[history.length - 1].date;
      const existing = dailyPnlMap.get(lastDate) || 0;
      dailyPnlMap.set(lastDate, existing + mtmPnl);
    }
  }

  // Build daily P&L series
  const sortedDates = Array.from(dailyPnlMap.keys()).sort();
  let cumPnl = 0;
  const dailyPnL: DailyPnL[] = sortedDates.map((date) => {
    const pnl = dailyPnlMap.get(date) || 0;
    cumPnl += pnl;
    return { date, pnl: Math.round(pnl * 100) / 100, cumulativePnl: Math.round(cumPnl * 100) / 100 };
  });

  // Fill in missing dates
  const allDates: DailyPnL[] = [];
  if (dailyPnL.length > 0) {
    const start = new Date(dailyPnL[0].date);
    const end = new Date(dailyPnL[dailyPnL.length - 1].date);
    const pnlByDate = new Map(dailyPnL.map((d) => [d.date, d]));
    let cumulative = 0;
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      const dateStr = d.toISOString().split("T")[0];
      const entry = pnlByDate.get(dateStr);
      if (entry) {
        cumulative = entry.cumulativePnl;
        allDates.push(entry);
      } else {
        allDates.push({ date: dateStr, pnl: 0, cumulativePnl: cumulative });
      }
    }
  }

  // Compute metrics
  const totalPnL = allDates.length > 0 ? allDates[allDates.length - 1].cumulativePnl : 0;
  const winTrades = allTrades.filter((t) => t.pnl > 0);
  const winRate = allTrades.length > 0 ? winTrades.length / allTrades.length : 0;
  const avgSpreadCaptured =
    winTrades.length > 0
      ? winTrades.reduce((s, t) => s + t.pnl, 0) / winTrades.length
      : 0;

  // Sharpe ratio (annualized, daily returns)
  const dailyReturns = allDates.map((d) => d.pnl);
  const mean = dailyReturns.reduce((s, r) => s + r, 0) / (dailyReturns.length || 1);
  const variance =
    dailyReturns.reduce((s, r) => s + (r - mean) ** 2, 0) / (dailyReturns.length || 1);
  const stdDev = Math.sqrt(variance);
  const sharpeRatio = stdDev > 0 ? (mean / stdDev) * Math.sqrt(252) : 0;

  // Max drawdown
  let peak = 0;
  let maxDrawdown = 0;
  for (const d of allDates) {
    if (d.cumulativePnl > peak) peak = d.cumulativePnl;
    const drawdown = peak - d.cumulativePnl;
    if (drawdown > maxDrawdown) maxDrawdown = drawdown;
  }

  const fillRate = allTrades.length > 0 ? Math.min(1, allTrades.length / (filteredMarkets.length * 90 * 0.5)) : 0;

  return {
    config,
    totalPnL: Math.round(totalPnL * 100) / 100,
    sharpeRatio: Math.round(sharpeRatio * 100) / 100,
    maxDrawdown: Math.round(maxDrawdown * 100) / 100,
    winRate: Math.round(winRate * 1000) / 1000,
    totalTrades: allTrades.length,
    fillRate: Math.round(fillRate * 1000) / 1000,
    avgSpreadCaptured: Math.round(avgSpreadCaptured * 10000) / 10000,
    dailyPnL: allDates,
    trades: allTrades.sort((a, b) => b.timestamp.localeCompare(a.timestamp)).slice(0, 200),
  };
}
