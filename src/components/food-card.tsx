"use client";

import Link from "next/link";
import { useCart } from "@/lib/cart-context";
import type { Food, FoodRating } from "@/lib/types";
import { formatCurrency } from "@/lib/utils";

export function FoodCard({
  food,
  rating,
}: {
  food: Food;
  rating?: FoodRating;
}) {
  const { addItem } = useCart();

  return (
    <article className="menu-food-card group flex flex-col overflow-hidden">
      <Link
        href={`/menu/${food.id}`}
          className="relative block aspect-[4/3] overflow-hidden bg-espresso/5"
      >
        {food.image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={food.image_url}
            alt={food.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.035]"
          />
        ) : (
          <div className="grid h-full w-full place-items-center font-display text-3xl text-espresso/20">
            EC
          </div>
        )}
        {food.is_featured && food.is_available && (
          <span className="absolute left-3 top-3 rounded-md bg-cream px-3 py-1.5 text-xs font-semibold text-espresso">
            Chef&apos;s pick
          </span>
        )}
        {!food.is_available && (
          <span className="absolute inset-0 grid place-items-center bg-espresso/70 backdrop-blur-sm text-sm font-semibold text-cream">
            Currently unavailable
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col gap-2 p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-display text-xl leading-tight text-espresso">{food.name}</h3>
          <span className="whitespace-nowrap pt-1 text-sm font-semibold text-coffee">
            {formatCurrency(food.price)}
          </span>
        </div>
        <p className="line-clamp-2 text-xs leading-relaxed text-espresso/60 sm:text-sm">
          {food.description ?? "Freshly made at Ella Kitchen Café."}
        </p>
        {rating && rating.review_count > 0 && (
          <p className="flex items-center gap-1.5 text-xs text-espresso/50 pt-1">
            <span className="text-caramel" aria-hidden="true">
              ★
            </span>
            <span className="font-semibold text-espresso/80">
              {Number(rating.average_rating).toFixed(1)}
            </span>
            <span>
              ({rating.review_count} review
              {rating.review_count === 1 ? "" : "s"})
            </span>
          </p>
        )}
        <button
          type="button"
          disabled={!food.is_available}
          onClick={() =>
            addItem({
              id: food.id,
              name: food.name,
              price: Number(food.price),
              image_url: food.image_url,
            })
          }
          className="btn btn-outline btn-sm mt-auto w-full py-2.5"
        >
          {food.is_available ? "Add to cart" : "Unavailable"}
        </button>
      </div>
    </article>
  );
}
