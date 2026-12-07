import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { checkRateLimit, getClientIp, sanitizeText } from "@/lib/security";
import { productQuestionSchema } from "@/lib/validation";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const productId = (searchParams.get("productId") || "").trim();
  if (!productId) {
    return NextResponse.json({ questions: [] });
  }
  const questions = await db.getProductQuestions(productId);
  return NextResponse.json({ questions });
}

export async function POST(request: Request) {
  const ip = getClientIp(request.headers);
  const rl = checkRateLimit(`product-qa:${ip}`, 8, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many questions. Wait ${rl.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  try {
    const body = await request.json();
    const parsed = productQuestionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid question details" },
        { status: 400 }
      );
    }

    const { productId, askerName, askerPhone, question } = parsed.data;
    const product = await db.getProductById(productId);
    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    const saved = await db.submitProductQuestion({
      id: `qa-${crypto.randomUUID().slice(0, 8)}`,
      productId,
      askerName: sanitizeText(askerName, 80),
      askerPhone: askerPhone || undefined,
      question: sanitizeText(question, 400),
      isApproved: false,
      createdAt: new Date().toISOString(),
    });

    return NextResponse.json(
      {
        question: saved,
        message: "Thank you! Our Tanda textile desk will answer & publish your question shortly.",
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to submit question right now." },
      { status: 500 }
    );
  }
}
