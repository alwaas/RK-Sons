import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { sendPasswordResetOtpEmail } from "@/lib/email";
import {
  checkRateLimit,
  getClientIp,
  signPasswordResetToken,
  verifyPasswordResetToken,
} from "@/lib/security";

export async function POST(request: Request) {
  const ip = getClientIp(request.headers);
  const rl = checkRateLimit(`reset:${ip}`, 5, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many reset requests. Try again in ${rl.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  try {
    const body = await request.json();
    const action = String(body.action || "request");
    const email = String(body.email || "").trim().toLowerCase();

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Enter a valid email address." },
        { status: 400 }
      );
    }

    if (action === "request") {
      const exists = await db.userExistsByEmail(email);
      const otp = String(crypto.randomInt(100000, 999999));
      const resetToken = signPasswordResetToken(email, otp);

      if (exists) {
        await sendPasswordResetOtpEmail(email, otp);
      }

      const isDevPreview =
        process.env.NODE_ENV !== "production" && !process.env.RESEND_API_KEY;

      return NextResponse.json({
        ok: true,
        resetToken,
        message:
          "If an account exists for this email, a 6-digit reset OTP has been sent (valid for 10 minutes).",
        ...(isDevPreview && exists ? { devPreviewOtp: otp } : {}),
      });
    }

    if (action === "confirm") {
      const otpRl = checkRateLimit(`reset-confirm:${email}`, 5, 600_000);
      if (!otpRl.allowed) {
        return NextResponse.json(
          {
            error: `Too many wrong OTP attempts for this email. Try again in ${otpRl.retryAfterSeconds}s.`,
          },
          { status: 429 }
        );
      }

      const otp = String(body.otp || "").trim();
      const resetToken = String(body.resetToken || "");
      const newPassword = String(body.newPassword || "");

      if (newPassword.length < 6 || newPassword.length > 100) {
        return NextResponse.json(
          { error: "New password must be 6–100 characters." },
          { status: 400 }
        );
      }

      const validOtp = verifyPasswordResetToken(email, otp, resetToken);
      if (!validOtp) {
        return NextResponse.json(
          { error: "Invalid or expired OTP verification code." },
          { status: 400 }
        );
      }

      const updated = await db.resetUserPassword(email, newPassword);
      if (!updated) {
        return NextResponse.json(
          { error: "Unable to update password." },
          { status: 404 }
        );
      }

      return NextResponse.json({
        ok: true,
        message: "Password updated securely! You can now sign in.",
      });
    }

    return NextResponse.json({ error: "Invalid reset action" }, { status: 400 });
  } catch {
    return NextResponse.json(
      { error: "Unable to process password reset" },
      { status: 500 }
    );
  }
}
