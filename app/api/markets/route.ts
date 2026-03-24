import { NextResponse } from "next/server";
import marketsData from "@/data/markets.json";

export async function GET() {
  return NextResponse.json(marketsData);
}
