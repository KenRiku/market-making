// Generates simulated historical price data for backtesting
// Uses seeded pseudo-random walks anchored to current market prices

export interface PriceSnapshot {
  date: string;
  midprice: number;
  volume: number;
}

function seededRandom(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) & 0xffffffff;
    return (s >>> 0) / 0xffffffff;
  };
}

export function generateHistoricalPrices(
  marketId: string,
  currentMidprice: number,
  days: number = 90
): PriceSnapshot[] {
  const rand = seededRandom(hashString(marketId));
  const snapshots: PriceSnapshot[] = [];

  // Work backwards from current price
  let price = currentMidprice;
  const endDate = new Date("2025-12-23");

  const prices: number[] = [price];
  for (let i = 0; i < days - 1; i++) {
    const volatility = 0.015;
    const drift = rand() * volatility * 2 - volatility;
    price = Math.max(0.02, Math.min(0.98, price - drift));
    prices.unshift(price);
  }

  for (let i = 0; i < days; i++) {
    const date = new Date(endDate);
    date.setDate(date.getDate() - (days - 1 - i));
    snapshots.push({
      date: date.toISOString().split("T")[0],
      midprice: Math.round(prices[i] * 1000) / 1000,
      volume: Math.round(5000 + rand() * 50000),
    });
  }

  return snapshots;
}

function hashString(str: string): number {
  let hash = 5381;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) + hash + str.charCodeAt(i);
    hash = hash & hash;
  }
  return Math.abs(hash);
}
