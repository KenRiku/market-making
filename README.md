# MarketForge

**AI-powered market-making backtest simulator for prediction markets.**

MarketForge lets you configure automated market-making strategies, simulate them against 90 days of synthetic historical prediction market data, and analyze performance metrics before risking real capital.

---

## What it does

- **Market Browser** — Browse 30+ mock prediction markets across 6 categories (crypto, politics, economics, sports, weather, entertainment) with real-time-style bid/ask spreads
- **AI Fair Value** — Click any market to get an AI-generated probability estimate and reasoning (requires OpenAI API key)
- **Strategy Configurator** — Set your spread width, max position size, risk tolerance, and market categories
- **Backtesting Engine** — Simulate your market-making strategy against 90 days of synthetic orderbook data
- **P&L Dashboard** — Cumulative P&L chart, Sharpe ratio, max drawdown, win rate, and full trade log

---

## Running locally

### Prerequisites

- Node.js 18+
- npm

### Setup

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env.local
# Edit .env.local and add your OpenAI API key (optional — app works without it)

# 3. Start dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

The app works fully without an OpenAI API key — the AI fair value feature returns mock estimates when no key is present.

---

## Deploying to Vercel

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel

# Set environment variable in Vercel dashboard:
# OPENAI_API_KEY = your key
```

Or connect your GitHub repo to [vercel.com](https://vercel.com) for automatic deployments.

---

## Architecture

```
app/
  page.tsx              -> Dashboard (summary metrics + P&L sparkline)
  markets/page.tsx      -> Market browser with AI fair value panel
  strategy/page.tsx     -> Strategy parameter configurator
  backtest/page.tsx     -> Backtest results with charts and trade log
  api/
    markets/route.ts    -> Serves market data
    fair-value/route.ts -> AI probability estimation (OpenAI)
    backtest/route.ts   -> Runs backtesting simulation

lib/
  types.ts              -> TypeScript interfaces
  backtest.ts           -> Backtesting engine
  historical-data.ts    -> Synthetic price data generator
  utils.ts              -> Utility functions

data/
  markets.json          -> 30+ seed markets
```

---

## Disclaimer

This is a simulation tool only. It does not connect to live markets or place real trades. All historical data is synthetically generated for demonstration purposes. Past simulated performance does not guarantee future results. Prediction market trading involves significant risk.
