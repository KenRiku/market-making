import { NextRequest, NextResponse } from "next/server";
import { runBacktest } from "@/lib/backtest";
import { StrategyConfig } from "@/lib/types";

export async function POST(req: NextRequest) {
  const config: StrategyConfig = await req.json();
  const result = runBacktest(config);
  return NextResponse.json(result);
}
