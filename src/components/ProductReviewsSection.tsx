"use client";

import React, { useState } from "react";
import { CheckCircle2, ImagePlus, Star, X } from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import type { ProductReview } from "@/types/store";

export function ProductReviewsSection({
  productId,
  initialReviews,
}: {
  productId: string;
  initialReviews: ProductReview[];
}) {
  const { showToast } = useStore();
  const [reviews, setReviews] = useState<ProductReview[]>(initialReviews);
  const [formOpen, setFormOpen] = useState(false);
  const [orderNumber, setOrderNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState("");
  const [comment, setComment] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)
      : null;

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputEl = e.target;
    const file = inputEl.files?.[0];
    if (!file) return;

    if (!orderNumber.trim() || phone.replace(/\D/g, "").length !== 10) {
      setError("Please enter your Order Number and 10-digit checkout phone before adding photos.");
      inputEl.value = "";
      return;
    }
    if (photos.length >= 2) {
      showToast("Maximum 2 customer photos per review", "info");
      inputEl.value = "";
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setError("Photo must be under 4 MB.");
      inputEl.value = "";
      return;
    }

    setError("");
    setUploadingPhoto(true);
    const toastId = showToast("Uploading review photo...", "pending");
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("orderNumber", orderNumber.trim().toUpperCase());
      fd.append("phone", phone.replace(/\D/g, "").slice(-10));
      fd.append("productId", productId);

      const res = await fetch("/api/reviews/upload", { method: "POST", body: fd });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.url) {
        setPhotos((prev) => [...prev.slice(0, 1), json.url]);
        showToast("Review photo attached", "success", { id: toastId });
      } else {
        const msg = json.error || "Photo upload failed";
        setError(msg);
        showToast(msg, "error", { id: toastId });
      }
    } catch {
      showToast("Network error uploading photo", "error", { id: toastId });
    } finally {
      setUploadingPhoto(false);
      inputEl.value = "";
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId,
          orderNumber,
          phone,
          rating,
          title,
          comment,
          photos,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Unable to verify order for review.");
      } else {
        if (json.requiresModeration) {
          setSuccessMsg(
            "Thank you! Your photo review is submitted and awaits Admin photo approval before appearing publicly."
          );
        } else {
          setReviews((prev) => [json.review, ...prev]);
          setSuccessMsg("Thank you! Your verified buyer review is now live.");
        }
        setOrderNumber("");
        setPhone("");
        setTitle("");
        setComment("");
        setPhotos([]);
        setFormOpen(false);
      }
    } catch {
      setError("Network error while submitting review.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="mt-12 rounded-3xl border border-ivory-300 bg-white p-5 sm:p-8 shadow-card dark:border-ink-700/60 dark:bg-[#201B18]">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-ivory-200 pb-4 dark:border-ink-700">
        <div>
          <h2 className="font-serif text-2xl font-bold text-ink-900 dark:text-ivory-50">
            Verified Customer Reviews
          </h2>
          <p className="mt-1 text-xs text-ink-500 dark:text-ink-300">
            {avgRating
              ? `${avgRating} / 5 across ${reviews.length} verified ${reviews.length === 1 ? "order" : "orders"}`
              : "100% genuine reviews only — verified against completed R K & Sons orders."}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setFormOpen((v) => !v)}
          className="h-10 rounded-xl border border-maroon-600/30 bg-ivory-50 px-4 text-xs font-bold text-maroon-700 hover:bg-maroon-50 dark:border-gold-500/40 dark:bg-[#292320] dark:text-gold-300"
        >
          {formOpen ? "Close Review Form" : "Write a Verified Review"}
        </button>
      </div>

      {successMsg && (
        <p className="mt-4 rounded-xl bg-emerald-50 p-3 text-xs font-semibold text-emerald-800">
          {successMsg}
        </p>
      )}

      {formOpen && (
        <form
          onSubmit={handleSubmit}
          className="mt-5 grid gap-3 rounded-2xl border border-ivory-200 bg-ivory-50 p-4 sm:grid-cols-2 dark:border-ink-700 dark:bg-[#292320]"
        >
          {error && (
            <p className="sm:col-span-2 rounded-xl bg-red-50 p-3 text-xs font-medium text-red-700">
              {error}
            </p>
          )}
          <div>
            <label className="block text-xs font-bold">Order Number *</label>
            <input
              required
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value.toUpperCase())}
              placeholder="e.g. RKS-2026-1001"
              className="mt-1 h-10 w-full rounded-xl border border-ivory-300 bg-white px-3 text-base sm:text-xs font-mono uppercase dark:border-ink-700 dark:bg-[#201B18]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold">Checkout Mobile No. *</label>
            <input
              required
              type="tel"
              maxLength={10}
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
              placeholder="10-digit order phone"
              className="mt-1 h-10 w-full rounded-xl border border-ivory-300 bg-white px-3 text-base sm:text-xs dark:border-ink-700 dark:bg-[#201B18]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold">Rating</label>
            <select
              value={rating}
              onChange={(e) => setRating(Number(e.target.value))}
              className="mt-1 h-10 w-full rounded-xl border border-ivory-300 bg-white px-3 text-base sm:text-xs font-bold dark:border-ink-700 dark:bg-[#201B18]"
            >
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>
                  {n} Star{n > 1 ? "s" : ""}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold">Review Title *</label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Soft pure cotton fabric"
              className="mt-1 h-10 w-full rounded-xl border border-ivory-300 bg-white px-3 text-base sm:text-xs dark:border-ink-700 dark:bg-[#201B18]"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold">Your Feedback *</label>
            <textarea
              required
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Share fabric feel, color accuracy, or fit experience..."
              className="mt-1 w-full rounded-xl border border-ivory-300 bg-white p-3 text-base sm:text-xs dark:border-ink-700 dark:bg-[#201B18]"
            />
          </div>
          <div className="sm:col-span-2 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold">
                Add Fabric / Packaging Photos (Optional, up to 2 • Verified Orders Only)
              </span>
              {photos.length < 2 && (
                <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-ivory-300 bg-white px-3 text-xs font-bold text-maroon-700 hover:bg-ivory-100 dark:border-ink-700 dark:bg-[#201B18] dark:text-gold-300">
                  <ImagePlus className="h-3.5 w-3.5" />
                  {uploadingPhoto ? "Uploading..." : "Add Photo"}
                  <input
                    type="file"
                    disabled={uploadingPhoto}
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                </label>
              )}
            </div>
            {photos.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {photos.map((url, idx) => (
                  <div
                    key={`${url}-${idx}`}
                    className="relative h-16 w-16 overflow-hidden rounded-xl border border-ivory-300 bg-white"
                  >
                    <img
                      src={url}
                      alt={`Review attachment ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setPhotos((prev) => prev.filter((_, i) => i !== idx))
                      }
                      aria-label="Remove attached photo"
                      className="absolute right-1 top-1 rounded-full bg-black/70 p-0.5 text-white hover:bg-red-600"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="sm:col-span-2 h-11 rounded-xl bg-maroon-600 text-xs font-bold text-white hover:bg-maroon-700 disabled:opacity-60"
          >
            {submitting ? "Verifying Order..." : "Verify & Publish Review"}
          </button>
        </form>
      )}

      {reviews.length === 0 ? (
        <p className="mt-5 text-sm text-ink-500 dark:text-ink-300">
          No verified reviews yet for this product. Bought this item? Click{" "}
          <strong>Write a Verified Review</strong> with your Order Number.
        </p>
      ) : (
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          {reviews.map((rev) => (
            <article
              key={rev.id}
              className="rounded-2xl border border-ivory-200 bg-ivory-50/70 p-4 dark:border-ink-700 dark:bg-[#292320]"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1 text-gold-600 dark:text-gold-300">
                  {Array.from({ length: rev.rating }).map((_, idx) => (
                    <Star key={idx} className="h-3.5 w-3.5 fill-current" />
                  ))}
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Verified Purchase
                </span>
              </div>
              <h3 className="mt-2 text-sm font-bold text-ink-900 dark:text-ivory-100">
                {rev.title}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-ink-700 dark:text-ink-300">
                {rev.comment}
              </p>
              {rev.photos && rev.photos.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {rev.photos.map((photo, idx) => (
                    <a
                      key={`${rev.id}-img-${idx}`}
                      href={photo}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="overflow-hidden rounded-xl border border-ivory-300 hover:border-maroon-500"
                    >
                      <img
                        src={photo}
                        alt={`Verified buyer photo ${idx + 1}`}
                        className="h-16 w-16 object-cover"
                      />
                    </a>
                  ))}
                </div>
              )}
              <p className="mt-2 text-[11px] text-ink-500">
                {rev.reviewerName} • {new Date(rev.createdAt).toLocaleDateString("en-IN")}
              </p>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

