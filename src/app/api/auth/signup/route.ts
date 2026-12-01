import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import {
  checkRateLimit,
  getClientIp,
  getSessionCookieName,
  sanitizeText,
  signSessionToken,
} from "@/lib/security";
import { signupSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const ip = getClientIp(request.headers);
  const rl = checkRateLimit(`signup:${ip}`, 8, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many requests. Please wait ${rl.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  try {
    const body = await request.json();
    const parsed = signupSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid signup details" },
        { status: 400 }
      );
    }

    const result = await db.createUser({
      email: parsed.data.email,
      fullName: sanitizeText(parsed.data.fullName, 80),
      phone: parsed.data.phone,
      password: parsed.data.password,
    });

    if (result.error || !result.user) {
      return NextResponse.json(
        { error: result.error || "Unable to register" },
        { status: 400 }
      );
    }

    const token = signSessionToken({
      userId: result.user.id,
      email: result.user.email,
      fullName: result.user.fullName,
      role: result.user.role,
    });

    const res = NextResponse.json({
      user: {
        id: result.user.id,
        email: result.user.email,
        fullName: result.user.fullName,
        phone: result.user.phone,
        role: result.user.role,
      },
    });

    res.cookies.set(getSessionCookieName(), token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    res.cookies.set("rk_auth", "1", {
      httpOnly: false,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return res;
  } catch {
    return NextResponse.json({ error: "Signup failed" }, { status: 500 });
  }
}
