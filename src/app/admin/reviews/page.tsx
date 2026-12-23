"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Review } from "@/lib/types";
import { formatDateTime, orderCode } from "@/lib/utils";

type AdminReviewRow = Review & {
  foods?: { name: string | null } | null;
};

function Stars({ value }: { value: number }) {
  return (
    <span
      className="inline-flex items-center gap-0.5"
      aria-label={`${value} out of 5`}
    >
      {[1, 2, 3, 4, 5].map((star) => (
        <svg
          key={star}
          viewBox="0 0 20 20"
          className={`h-4 w-4 ${
            star <= value ? "text-caramel" : "text-espresso/15"
          }`}
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M10 1.6l2.5 5.1 5.6.8-4 3.9.9 5.6-5-2.6-5 2.6.9-5.6-4-3.9 5.6-.8z" />
        </svg>
      ))}
    </span>
  );
}

export default function AdminReviewsPage() {
  const supabase = useMemo(() => createClient(), []);
  const [reviews, setReviews] = useState<AdminReviewRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | "visible" | "hidden">("all");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);

    const { data, error: queryError } = await supabase
      .from("reviews")
      .select("*, foods(name)")
      .order("created_at", { ascending: false })
      .limit(300);

    if (queryError) setError(queryError.message);
    else setReviews((data ?? []) as AdminReviewRow[]);

    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    load();
  }, [load]);

  async function toggleVisibility(review: AdminReviewRow) {
    setBusyId(review.id);
    setError(null);

    const { error: updateError } = await supabase
      .from("reviews")
      .update({ is_visible: !review.is_visible })
      .eq("id", review.id);

    if (updateError) {
      setError(updateError.message);
    } else {
      setReviews((prev) =>
        prev.map((row) =>
          row.id === review.id ? { ...row, is_visible: !row.is_visible } : row
        )
      );
    }

    setBusyId(null);
  }

  async function removeReview(review: AdminReviewRow) {
    if (!window.confirm("Delete this review permanently?")) return;

    setBusyId(review.id);
    setError(null);

    const { error: deleteError } = await supabase
      .from("reviews")
      .delete()
      .eq("id", review.id);

    if (deleteError) {
      setError(deleteError.message);
    } else {
      setReviews((prev) => prev.filter((row) => row.id !== review.id));
    }

    setBusyId(null);
  }

  const filtered = useMemo(() => {
    if (filter === "visible") return reviews.filter((row) => row.is_visible);
    if (filter === "hidden") return reviews.filter((row) => !row.is_visible);
    return reviews;
  }, [reviews, filter]);

  const hiddenCount = reviews.filter((row) => !row.is_visible).length;
  const average =
    reviews.length > 0
      ? reviews.reduce((sum, row) => sum + row.rating, 0) / reviews.length
      : 0;

  return (
    <div>
      <header className="flex flex-col gap-3 border-b border-espresso/10 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">Guest feedback</p>
          <h1 className="mt-2 font-display text-4xl tracking-tight">Reviews</h1>
          <p className="mt-2 max-w-xl text-sm text-espresso/55">
            Moderate dish reviews. Hidden reviews disappear from the menu and
            stop counting toward a dish&apos;s rating.
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          disabled={loading}
          className="btn btn-outline btn-sm w-fit"
        >
          {loading ? "Refreshing…" : "Refresh"}
        </button>
      </header>

      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        <div className="card p-4">
          <p className="text-xs uppercase tracking-wide text-espresso/45">
            Total reviews
          </p>
          <p className="mt-1 font-display text-3xl">{reviews.length}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs uppercase tracking-wide text-espresso/45">
            Average rating
          </p>
          <p className="mt-1 flex items-center gap-2 font-display text-3xl">
            {average ? average.toFixed(1) : "—"}
            {average > 0 && <Stars value={Math.round(average)} />}
          </p>
        </div>
        <div className="card p-4">
          <p className="text-xs uppercase tracking-wide text-espresso/45">
            Hidden
          </p>
          <p className="mt-1 font-display text-3xl">{hiddenCount}</p>
        </div>
      </div>

      {error && (
        <p className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </p>
      )}

      <div className="mt-6 flex flex-wrap gap-2">
        {(["all", "visible", "hidden"] as const).map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => setFilter(value)}
            className={`rounded-full border px-3.5 py-2 text-xs font-semibold capitalize transition ${
              filter === value
                ? "border-espresso bg-espresso text-cream"
                : "border-espresso/15 bg-white/70 text-espresso/60 hover:border-espresso/35"
            }`}
          >
            {value}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="mt-4 space-y-3">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="h-24 animate-pulse rounded-2xl bg-espresso/5"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <p className="card mt-4 px-5 py-12 text-center text-sm text-espresso/50">
          No reviews in this view yet.
        </p>
      ) : (
        <ul className="mt-4 space-y-3">
          {filtered.map((review) => (
            <li key={review.id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold">{review.author_name}</p>
                    <Stars value={review.rating} />
                    {!review.is_visible && (
                      <span className="badge bg-rose-100 text-rose-800">
                        Hidden
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-espresso/45">
                    {review.foods?.name ?? "Removed dish"} · Order{" "}
                    {orderCode(review.order_id)} ·{" "}
                    {formatDateTime(review.created_at)}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={busyId === review.id}
                    onClick={() => toggleVisibility(review)}
                    className="btn btn-outline btn-sm"
                  >
                    {review.is_visible ? "Hide" : "Show"}
                  </button>
                  <button
                    type="button"
                    disabled={busyId === review.id}
                    onClick={() => removeReview(review)}
                    className="btn btn-danger btn-sm"
                  >
                    Delete
                  </button>
                </div>
              </div>

              {review.comment && (
                <p className="mt-3 rounded-xl bg-espresso/[0.03] px-4 py-3 text-sm leading-relaxed text-espresso/70">
                  “{review.comment}”
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
