"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { CategoryTabs } from "@/components/category-tabs";
import { FoodCard } from "@/components/food-card";
import { SearchBar } from "@/components/search-bar";
import { createClient } from "@/lib/supabase/client";
import { shuffle } from "@/lib/utils";
import type { Category, Food, FoodRating } from "@/lib/types";

export default function MenuPage() {
  const supabase = useMemo(() => createClient(), []);
  const [categories, setCategories] = useState<Category[]>([]);
  const [foods, setFoods] = useState<Food[]>([]);
  const [ratings, setRatings] = useState<Record<string, FoodRating>>({});
  const [activeCategory, setActiveCategory] = useState("all");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const [categoryResult, foodResult] = await Promise.all([
          supabase.from("categories").select("*").order("sort_order"),
          supabase.from("foods").select("*").order("name"),
        ]);

        if (!active) return;

        if (categoryResult.error) throw categoryResult.error;
        if (foodResult.error) throw foodResult.error;

        const loadedCategories = (categoryResult.data ?? []) as Category[];
        setCategories(loadedCategories);
        const requestedCategory = new URLSearchParams(window.location.search).get("category");
        const matchedCategory = loadedCategories.find((category) => category.name === requestedCategory);
        if (matchedCategory) setActiveCategory(matchedCategory.id);
        setFoods(shuffle((foodResult.data ?? []) as Food[]));

        const { data: ratingRows } = await supabase
          .from("food_ratings")
          .select("food_id, average_rating, review_count");

        if (!active) return;

        const ratingMap: Record<string, FoodRating> = {};
        ((ratingRows ?? []) as FoodRating[]).forEach((row) => {
          ratingMap[row.food_id] = row;
        });
        setRatings(ratingMap);
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : "Could not load the menu. Please try again."
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [supabase]);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return foods.filter((food) => {
      const inCategory =
        activeCategory === "all" || food.category_id === activeCategory;
      const matchesTerm =
        !term ||
        food.name.toLowerCase().includes(term) ||
        (food.description ?? "").toLowerCase().includes(term);
      return inCategory && matchesTerm;
    });
  }, [foods, activeCategory, query]);

  const activeName =
    categories.find((category) => category.id === activeCategory)?.name ??
    "Everything";

  const featuredFoods = useMemo(
    () => foods.filter((food) => food.is_featured && food.is_available),
    [foods]
  );

  const featuredCategories = useMemo(
    () => categories.filter((category) => category.is_featured),
    [categories]
  );

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <header className="flex flex-col gap-8 border-b border-espresso/10 pb-12 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <h1 className="font-display text-4xl tracking-tight text-espresso sm:text-6xl">
            Our menu
          </h1>
          <p className="mt-4 text-base leading-relaxed text-espresso/70 sm:text-lg">
            Browse Ethiopian dishes, breakfast, pizza and fresh juices.
          </p>
        </div>

        <div className="w-full max-w-md">
          <SearchBar value={query} onChange={setQuery} />
        </div>
      </header>

      {!loading && !query && featuredCategories.length > 0 && (
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-espresso/40">
            Categories
          </span>
          {featuredCategories.map((category) => (
            <button
              key={category.id}
              type="button"
              onClick={() => setActiveCategory(category.id)}
              className="rounded-full border border-espresso/15 bg-white/70 px-4 py-1.5 text-xs font-medium text-espresso/70 transition-all duration-300 ease-expo hover:border-espresso/35 hover:bg-white hover:text-espresso"
            >
              {category.name}
            </button>
          ))}
        </div>
      )}

      <div className="mt-10 flex flex-col gap-6">
        <CategoryTabs
          categories={categories}
          active={activeCategory}
          onChange={setActiveCategory}
        />

        <div className="flex items-center justify-between text-xs font-medium text-espresso/50 uppercase tracking-wider">
          <span>
            {loading ? "Loading menu…" : `${filtered.length} items in ${activeName}`}
          </span>
          {(query || activeCategory !== "all") && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setActiveCategory("all");
              }}
              className="text-coffee hover:text-espresso transition"
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="mt-10 rounded-3xl border border-rose-100 bg-rose-50/50 px-6 py-6 text-sm text-rose-900">
              <p className="font-semibold">Could not load the menu.</p>
          <p className="mt-1.5 text-rose-800/80">{error}</p>
        </div>
      )}

      {!loading && !query && activeCategory === "all" && featuredFoods.length > 0 && (
        <section className="mt-16">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="mt-2 font-display text-3xl tracking-tight text-espresso">
                Chef&apos;s picks
              </h2>
            </div>
            <span className="text-xs font-medium text-espresso/45">
              {featuredFoods.length} favourites on rotation
            </span>
          </div>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featuredFoods.slice(0, 3).map((food) => (
              <FoodCard
                key={`featured-${food.id}`}
                food={food}
                rating={ratings[food.id]}
              />
            ))}
          </div>
        </section>
      )}

      <section className="mt-16">
        {loading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="card overflow-hidden h-[400px] animate-pulse bg-espresso/5" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="card grid place-items-center px-8 py-24 text-center rounded-3xl">
            <div>
              <p className="font-display text-3xl text-espresso">Nothing matches yet</p>
              <p className="mt-3 text-sm text-espresso/60">
                Try a different search or browse another category.
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setActiveCategory("all");
                }}
                className="btn btn-outline btn-sm mt-6"
              >
                Show everything
              </button>
            </div>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((food) => (
              <FoodCard
                key={food.id}
                food={food}
                rating={ratings[food.id]}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
