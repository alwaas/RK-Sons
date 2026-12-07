"use client";

import React, { useState } from "react";
import { HelpCircle, MessageSquarePlus } from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import type { ProductQuestion } from "@/types/store";

export function ProductQASection({
  productId,
  initialQuestions,
}: {
  productId: string;
  initialQuestions: ProductQuestion[];
}) {
  const { showToast } = useStore();
  const [questions] = useState<ProductQuestion[]>(initialQuestions);
  const [open, setOpen] = useState(false);
  const [askerName, setAskerName] = useState("");
  const [askerPhone, setAskerPhone] = useState("");
  const [question, setQuestion] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submittedMsg, setSubmittedMsg] = useState("");
  const [error, setError] = useState("");

  const handleAsk = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmittedMsg("");
    setSubmitting(true);
    const toastId = showToast("Submitting fabric question...", "pending");
    try {
      const res = await fetch("/api/products/questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId,
          askerName,
          askerPhone,
          question,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = json.error || "Unable to submit question.";
        setError(msg);
        showToast(msg, "error", { id: toastId });
      } else {
        setSubmittedMsg(
          json.message ||
            "Submitted! Our Tanda textile desk will answer & publish shortly."
        );
        showToast("Question received!", "success", { id: toastId });
        setAskerName("");
        setAskerPhone("");
        setQuestion("");
        setOpen(false);
      }
    } catch {
      showToast("Network error submitting question", "error", { id: toastId });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="mt-8 rounded-3xl border border-ivory-300 bg-white p-5 sm:p-8 shadow-card dark:border-ink-700/60 dark:bg-[#201B18]">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-ivory-200 pb-4 dark:border-ink-700">
        <div>
          <h2 className="inline-flex items-center gap-2 font-serif text-2xl font-bold text-ink-900 dark:text-ivory-50">
            <HelpCircle className="h-5 w-5 text-maroon-600 dark:text-gold-300" />
            Fabric &amp; Cut Questions ({questions.length})
          </h2>
          <p className="mt-1 text-xs text-ink-500 dark:text-ink-300">
            Ask our Tanda showroom team about GSM, wash care, cut length, or colour tone.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-maroon-600/30 bg-ivory-50 px-4 text-xs font-bold text-maroon-700 hover:bg-maroon-50 dark:border-gold-500/40 dark:bg-[#292320] dark:text-gold-300"
        >
          <MessageSquarePlus className="h-3.5 w-3.5" />
          {open ? "Close Question Form" : "Ask a Question"}
        </button>
      </div>

      {submittedMsg && (
        <p className="mt-4 rounded-xl bg-emerald-50 p-3 text-xs font-semibold text-emerald-800">
          {submittedMsg}
        </p>
      )}

      {open && (
        <form
          onSubmit={handleAsk}
          className="mt-4 grid gap-3 rounded-2xl border border-ivory-200 bg-ivory-50 p-4 sm:grid-cols-2 dark:border-ink-700 dark:bg-[#292320]"
        >
          {error && (
            <p className="sm:col-span-2 rounded-xl bg-red-50 p-3 text-xs font-medium text-red-700">
              {error}
            </p>
          )}
          <div>
            <label className="block text-xs font-bold">Your Name *</label>
            <input
              required
              value={askerName}
              onChange={(e) => setAskerName(e.target.value)}
              placeholder="e.g. Ayesha Khan"
              className="mt-1 h-10 w-full rounded-xl border border-ivory-300 bg-white px-3 text-base sm:text-xs dark:border-ink-700 dark:bg-[#201B18]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold">WhatsApp No. (Optional)</label>
            <input
              type="tel"
              maxLength={10}
              value={askerPhone}
              onChange={(e) => setAskerPhone(e.target.value.replace(/\D/g, ""))}
              placeholder="For direct showroom reply"
              className="mt-1 h-10 w-full rounded-xl border border-ivory-300 bg-white px-3 text-base sm:text-xs dark:border-ink-700 dark:bg-[#201B18]"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold">Your Question *</label>
            <textarea
              required
              rows={2}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="e.g. Is dupatta pure cotton or chiffon? Can we order 12 metres matching?"
              className="mt-1 w-full rounded-xl border border-ivory-300 bg-white p-3 text-base sm:text-xs dark:border-ink-700 dark:bg-[#201B18]"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="sm:col-span-2 h-10 rounded-xl bg-maroon-600 text-xs font-bold text-white hover:bg-maroon-700 disabled:opacity-60"
          >
            {submitting ? "Sending..." : "Submit Question to Showroom"}
          </button>
        </form>
      )}

      {questions.length === 0 ? (
        <p className="mt-4 text-sm text-ink-500 dark:text-ink-300">
          No published questions yet. Need fabric guidance? Click <strong>Ask a Question</strong> above.
        </p>
      ) : (
        <div className="mt-4 space-y-3">
          {questions.map((q) => (
            <div
              key={q.id}
              className="rounded-2xl border border-ivory-200 bg-ivory-50/70 p-4 dark:border-ink-700 dark:bg-[#292320]"
            >
              <p className="text-xs font-bold text-ink-900 dark:text-ivory-100">
                Q: {q.question}
              </p>
              {q.answer ? (
                <p className="mt-1.5 text-xs leading-relaxed text-maroon-800 dark:text-gold-200">
                  <strong>R K &amp; Sons Reply:</strong> {q.answer}
                </p>
              ) : null}
              <p className="mt-1.5 text-[11px] text-ink-500">
                Asked by {q.askerName} • {new Date(q.createdAt).toLocaleDateString("en-IN")}
              </p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
