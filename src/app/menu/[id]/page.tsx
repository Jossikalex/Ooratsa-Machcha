"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useCart } from "@/lib/cart-context";
import { createClient } from "@/lib/supabase/client";
import type { Food, FoodRating, Review } from "@/lib/types";
import { formatCurrency } from "@/lib/utils";

export default function FoodDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const supabase = useMemo(() => createClient(), []);
  const { addItem } = useCart();
  const [food, setFood] = useState<Food | null>(null);
  const [categoryName, setCategoryName] = useState<string | null>(null);
  const [rating, setRating] = useState<FoodRating | null>(null);
  const [reviewsList, setReviewsList] = useState<Review[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const { data, error: foodError } = await supabase
          .from("foods")
          .select("*")
          .eq("id", params.id)
          .maybeSingle();

        if (!active) return;

        if (foodError) throw foodError;
        if (!data) {
          setLoading(false);
          return;
        }

        const item = data as Food;
        setFood(item);

        if (item.category_id) {
          const { data: category } = await supabase
            .from("categories")
            .select("name")
            .eq("id", item.category_id)
            .maybeSingle();
          if (active) setCategoryName(category?.name ?? null);
        }

        const [ratingResult, reviewResult] = await Promise.all([
          supabase
            .from("food_ratings")
            .select("food_id, average_rating, review_count")
            .eq("food_id", item.id)
            .maybeSingle(),
          supabase
            .from("reviews")
            .select("*")
            .eq("food_id", item.id)
            .eq("is_visible", true)
            .order("created_at", { ascending: false })
            .limit(6),
        ]);

        if (!active) return;
        setRating((ratingResult.data as FoodRating | null) ?? null);
        setReviewsList((reviewResult.data ?? []) as Review[]);
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : "Could not load this item."
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [params.id, supabase]);

  function handleAdd() {
    if (!food) return;
    addItem(
      {
        id: food.id,
        name: food.name,
        price: Number(food.price),
        image_url: food.image_url,
      },
      quantity
    );
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1800);
  }

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-2">
          <div className="aspect-[4/3] animate-pulse rounded-[2rem] bg-espresso/10" />
          <div className="space-y-4">
            <div className="h-4 w-24 animate-pulse rounded bg-espresso/10" />
            <div className="h-10 w-2/3 animate-pulse rounded bg-espresso/10" />
            <div className="h-24 w-full animate-pulse rounded bg-espresso/10" />
          </div>
        </div>
      </div>
    );
  }

  if (!food) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-16 text-center sm:px-6">
        <p className="eyebrow">Menu</p>
        <h1 className="mt-3 font-display text-4xl">Item not found</h1>
        <p className="mt-3 text-sm text-espresso/55">
          It may have been removed from the menu.
        </p>
        {error && (
          <p className="mt-2 text-xs text-rose-600">{error}</p>
        )}
        <Link href="/menu" className="btn btn-primary mt-6">
          Back to the menu
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        href="/menu"
        className="inline-flex items-center gap-2 text-sm font-medium text-espresso/55 transition hover:text-espresso"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className="h-4 w-4"
          aria-hidden="true"
        >
          <path d="M19 12H5M11 6l-6 6 6 6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        Back to menu
      </Link>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:items-start">
        <div className="overflow-hidden rounded-[2rem] border border-espresso/10 bg-white p-2 shadow-soft">
          <div className="relative aspect-[4/3] overflow-hidden rounded-[1.6rem] bg-espresso/5">
            {food.image_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={food.image_url}
                alt={food.name}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="grid h-full w-full place-items-center font-display text-5xl text-espresso/15">
                EC
              </div>
            )}
            {!food.is_available && (
              <span className="absolute inset-0 grid place-items-center bg-espresso/60 text-sm font-semibold uppercase tracking-wide text-cream">
                Currently unavailable
              </span>
            )}
          </div>
        </div>

        <div className="lg:pt-2">
          <div className="flex flex-wrap items-center gap-2">
            {categoryName && (
              <span className="badge bg-espresso/5 text-espresso/60">
                {categoryName}
              </span>
            )}
            <span
              className={
                food.is_available
                  ? "badge bg-emerald-100 text-emerald-800"
                  : "badge bg-rose-100 text-rose-700"
              }
            >
              {food.is_available ? "Available now" : "Unavailable"}
            </span>
          </div>

          <h1 className="mt-4 font-display text-4xl leading-tight tracking-tight sm:text-5xl">
            {food.name}
          </h1>
          {rating && rating.review_count > 0 && (
            <div className="mt-3 flex items-center gap-2 text-sm text-espresso/55">
              <Stars value={Number(rating.average_rating)} />
              <span className="font-semibold text-espresso/75">
                {Number(rating.average_rating).toFixed(1)}
              </span>
              <span>
                ({rating.review_count} review
                {rating.review_count === 1 ? "" : "s"})
              </span>
            </div>
          )}
          <p className="mt-4 text-3xl font-display text-coffee">
            {formatCurrency(food.price)}
          </p>
          <p className="mt-5 max-w-lg text-base leading-relaxed text-espresso/65">
            {food.description ?? "Freshly made at Ella Kitchen Café."}
          </p>

          <div className="mt-8 rounded-2xl border border-espresso/10 bg-white/70 p-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="label mb-0">Quantity</p>
                <div className="mt-2 inline-flex items-center gap-1 rounded-full border border-espresso/15 bg-white px-1.5 py-1">
                  <button
                    type="button"
                    onClick={() => setQuantity((value) => Math.max(1, value - 1))}
                    className="grid h-8 w-8 place-items-center rounded-full text-espresso/60 hover:bg-espresso/5"
                    aria-label="Decrease quantity"
                  >
                    −
                  </button>
                  <span className="w-8 text-center text-sm font-semibold">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((value) => Math.min(20, value + 1))}
                    className="grid h-8 w-8 place-items-center rounded-full text-espresso/60 hover:bg-espresso/5"
                    aria-label="Increase quantity"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="text-right">
                <p className="text-xs uppercase tracking-wide text-espresso/45">
                  Item total
                </p>
                <p className="font-display text-2xl">
                  {formatCurrency(Number(food.price) * quantity)}
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={!food.is_available}
              onClick={handleAdd}
              className="btn btn-primary mt-5 w-full py-3"
            >
              {added
                ? "Added to cart ✓"
                : food.is_available
                  ? `Add ${quantity} to cart`
                  : "Unavailable"}
            </button>

            <Link href="/cart" className="btn btn-outline mt-2 w-full">
              Go to cart
            </Link>
          </div>
        </div>
      </div>

      {reviewsList.length > 0 && (
        <section className="mt-10 border-t border-espresso/10 pt-8">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="eyebrow">From the room</p>
              <h2 className="mt-1 font-display text-2xl tracking-tight">
                What guests say
              </h2>
            </div>
            {rating && (
              <p className="text-sm text-espresso/50">
                Average {Number(rating.average_rating).toFixed(1)} from{" "}
                {rating.review_count} review
                {rating.review_count === 1 ? "" : "s"}
              </p>
            )}
          </div>

          <ul className="mt-5 grid gap-4 sm:grid-cols-2">
            {reviewsList.map((review) => (
              <li key={review.id} className="card p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-semibold">{review.author_name}</p>
                  <Stars value={review.rating} />
                </div>
                {review.comment && (
                  <p className="mt-2 text-sm leading-relaxed text-espresso/65">
                    “{review.comment}”
                  </p>
                )}
                <p className="mt-2 text-[11px] text-espresso/35">
                  {new Date(review.created_at).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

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
            star <= Math.round(value) ? "text-caramel" : "text-espresso/15"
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
