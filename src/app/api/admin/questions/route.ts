import { NextResponse } from "next/server";
import { formatDbWriteError } from "@/lib/admin-helpers";
import { db } from "@/lib/db";
import { revalidateStorefront } from "@/lib/revalidate";
import { getCurrentSession, sanitizeText } from "@/lib/security";

export async function PATCH(request: Request) {
  const session = await getCurrentSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const id = sanitizeText(String(body.id || ""), 64);
    if (!id) {
      return NextResponse.json({ error: "Missing question id" }, { status: 400 });
    }

    const updated = await db.answerProductQuestion(id, {
      answer:
        body.answer !== undefined
          ? sanitizeText(String(body.answer), 600)
          : undefined,
      isApproved:
        typeof body.isApproved === "boolean" ? body.isApproved : undefined,
    });

    if (!updated) {
      return NextResponse.json({ error: "Question not found" }, { status: 404 });
    }

    revalidateStorefront();
    return NextResponse.json({ question: updated });
  } catch (err) {
    const formatted = formatDbWriteError(err, "Failed to update question");
    return NextResponse.json({ error: formatted.message }, { status: formatted.status });
  }
}

export async function DELETE(request: Request) {
  const session = await getCurrentSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = sanitizeText(searchParams.get("id") || "", 64);
    if (!id) {
      return NextResponse.json({ error: "Missing id" }, { status: 400 });
    }
    await db.deleteProductQuestion(id);
    revalidateStorefront();
    return NextResponse.json({ ok: true });
  } catch (err) {
    const formatted = formatDbWriteError(err, "Failed to delete question");
    return NextResponse.json({ error: formatted.message }, { status: formatted.status });
  }
}
