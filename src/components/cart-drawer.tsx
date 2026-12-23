"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useCart } from "@/lib/cart-context";
import { formatCurrency } from "@/lib/utils";

export function CartDrawer() {
  const { items, count, subtotal, setQuantity, removeItem } = useCart();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="relative grid h-10 w-10 place-items-center rounded-full border border-espresso/15 bg-white text-espresso transition hover:border-espresso/35"
        aria-label={`Open cart, ${count} items`}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          className="h-5 w-5"
          aria-hidden="true"
        >
          <path d="M6 8h12l-1 12H7L6 8Z" strokeLinejoin="round" />
          <path d="M9 8V6a3 3 0 0 1 6 0v2" strokeLinecap="round" />
        </svg>
        {count > 0 && (
          <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-caramel px-1 text-[10px] font-bold text-white">
            {count > 99 ? "99+" : count}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed inset-0 z-50">
          <button
            type="button"
            aria-label="Close cart"
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-espresso/40 backdrop-blur-sm"
          />
          <aside className="absolute right-0 top-0 flex h-full w-full max-w-md animate-slide-in flex-col border-l border-espresso/10 bg-cream shadow-2xl">
            <div className="flex items-center justify-between border-b border-espresso/10 px-5 py-4">
              <div>
                <p className="eyebrow">Your order</p>
                <h2 className="font-display text-2xl">Cart ({count})</h2>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="grid h-9 w-9 place-items-center rounded-full border border-espresso/15 bg-white"
                aria-label="Close cart"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  className="h-4 w-4"
                  aria-hidden="true"
                >
                  <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
                </svg>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4">
              {items.length === 0 ? (
                <div className="grid h-full place-items-center text-center">
                  <div>
                    <p className="font-display text-xl">Your cart is empty</p>
                    <p className="mt-1 text-sm text-espresso/55">
                      Add something delicious from the menu.
                    </p>
                    <Link
                      href="/menu"
                      onClick={() => setOpen(false)}
                      className="btn btn-primary btn-sm mt-4"
                    >
                      Browse the menu
                    </Link>
                  </div>
                </div>
              ) : (
                <ul className="space-y-4">
                  {items.map((item) => (
                    <li key={item.id} className="flex gap-3">
                      <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-espresso/5">
                        {item.image_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={item.image_url}
                            alt={item.name}
                            className="h-full w-full object-cover"
                          />
                        ) : null}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-3">
                          <p className="truncate text-sm font-semibold">
                            {item.name}
                          </p>
                          <button
                            type="button"
                            onClick={() => removeItem(item.id)}
                            className="text-xs font-medium text-espresso/40 hover:text-rose-600"
                          >
                            Remove
                          </button>
                        </div>
                        <div className="mt-2 flex items-center justify-between">
                          <div className="flex items-center gap-1 rounded-full border border-espresso/15 bg-white px-1">
                            <button
                              type="button"
                              onClick={() =>
                                setQuantity(item.id, item.quantity - 1)
                              }
                              className="grid h-6 w-6 place-items-center rounded-full text-espresso/60 hover:bg-espresso/5"
                              aria-label={`Decrease ${item.name}`}
                            >
                              −
                            </button>
                            <span className="w-6 text-center text-xs font-semibold">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setQuantity(item.id, item.quantity + 1)
                              }
                              className="grid h-6 w-6 place-items-center rounded-full text-espresso/60 hover:bg-espresso/5"
                              aria-label={`Increase ${item.name}`}
                            >
                              +
                            </button>
                          </div>
                          <span className="text-sm font-semibold text-coffee">
                            {formatCurrency(Number(item.price) * item.quantity)}
                          </span>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {items.length > 0 && (
              <div className="border-t border-espresso/10 bg-white/60 px-5 py-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-espresso/60">Subtotal</span>
                  <span className="font-display text-xl">
                    {formatCurrency(subtotal)}
                  </span>
                </div>
                <p className="mt-1 text-xs text-espresso/45">
                  Delivery fee is calculated at checkout.
                </p>
                <div className="mt-4 grid grid-cols-2 gap-2">
                  <Link
                    href="/cart"
                    onClick={() => setOpen(false)}
                    className="btn btn-outline"
                  >
                    View cart
                  </Link>
                  <Link
                    href="/checkout"
                    onClick={() => setOpen(false)}
                    className="btn btn-primary"
                  >
                    Checkout
                  </Link>
                </div>
              </div>
            )}
          </aside>
        </div>
      )}
    </>
  );
}
