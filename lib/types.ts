export interface Market {
  id: string;
  title: string;
  category: "politics" | "crypto" | "sports" | "economics" | "weather" | "entertainment";
  currentYesBid: number;
  currentYesAsk: number;
  volume24h: number;
  expirationDate: string;
  status: "open" | "closed" | "settled";
  description?: string;
}

export interface StrategyConfig {
  baseSpreadCents: number;
  maxPositionPerMarket: number;
  riskTolerance: "conservative" | "moderate" | "aggressive";
  categories: string[];
  volatilityAdaptive: boolean;
}

export interface AIFairValue {
  marketId: string;
  estimatedProbability: number;
  confidence: "low" | "medium" | "high";
  reasoning: string;
  generatedAt: string;
}

export interface Trade {
  id: string;
  marketId: string;
  marketTitle: string;
  side: "buy" | "sell";
  price: number;
  quantity: number;
  pnl: number;
  timestamp: string;
}

export interface DailyPnL {
  date: string;
  pnl: number;
  cumulativePnl: number;
}

export interface BacktestResult {
  config: StrategyConfig;
  totalPnL: number;
  sharpeRatio: number;
  maxDrawdown: number;
  winRate: number;
  totalTrades: number;
  fillRate: number;
  avgSpreadCaptured: number;
  dailyPnL: DailyPnL[];
  trades: Trade[];
}
