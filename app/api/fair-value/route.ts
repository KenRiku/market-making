import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";

export async function POST(req: NextRequest) {
  const { marketTitle, marketDescription, marketId } = await req.json();

  // Mock response if no API key
  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json({
      marketId,
      estimatedProbability: 0.45 + Math.random() * 0.2,
      confidence: "medium" as const,
      reasoning: "Based on current market conditions and recent news, this market appears fairly priced near current levels. Without live news data, this estimate reflects general uncertainty. Consider monitoring relevant news sources for updates that could shift the probability significantly.",
      generatedAt: new Date().toISOString(),
    });
  }

  try {
    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: `You are a probabilistic forecaster analyzing prediction markets. Given a market question, estimate the probability that it resolves YES. Today's date is ${new Date().toISOString().split('T')[0]}. Respond ONLY with a valid JSON object, no markdown.`,
        },
        {
          role: "user",
          content: `Market: "${marketTitle}"\nDescription: "${marketDescription || ''}"

Estimate the probability this market resolves YES. Return JSON with:
- estimatedProbability: number between 0 and 1
- confidence: "low" | "medium" | "high"
- reasoning: 2-3 sentence explanation of key factors`,
        },
      ],
      max_tokens: 300,
      temperature: 0.3,
    });

    const content = completion.choices[0].message.content || "{}";
    const parsed = JSON.parse(content);

    return NextResponse.json({
      marketId,
      estimatedProbability: Math.max(0.01, Math.min(0.99, parsed.estimatedProbability || 0.5)),
      confidence: parsed.confidence || "medium",
      reasoning: parsed.reasoning || "No reasoning provided.",
      generatedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error("OpenAI error:", error);
    return NextResponse.json(
      { error: "Failed to generate fair value estimate" },
      { status: 500 }
    );
  }
}
