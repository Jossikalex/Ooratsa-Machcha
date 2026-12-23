"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useCart } from "@/lib/cart-context";
import { formatCurrency, formatDateTime, orderCode } from "@/lib/utils";

type LastOrder = {
  id: string;
  token?: string;
  placedAt: string;
  itemCount: number;
  total: number;
};

const LAST_ORDER_KEY = "ella-cafe-last-order";

export default function CartPage() {
  const { items, count, subtotal, setQuantity, removeItem, clear } = useCart();
  const [lastOrder, setLastOrder] = useState<LastOrder | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(LAST_ORDER_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as LastOrder;
      if (parsed?.id && parsed?.placedAt) setLastOrder(parsed);
    } catch {
      // Ignore malformed storage.
    }
  }, []);

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      {lastOrder && (
        <div className="mb-8 rounded-3xl border border-emerald-200 bg-emerald-50/50 p-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-semibold text-emerald-900">Order placed and under review</p>
            <p className="mt-1 text-xs text-emerald-800/80 font-medium tracking-wide uppercase">
              {orderCode(lastOrder.id)} · {lastOrder.itemCount} item{lastOrder.itemCount === 1 ? "" : "s"} · {formatCurrency(lastOrder.total)} · {formatDateTime(lastOrder.placedAt)}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href={lastOrder.token ? `/orders/${lastOrder.id}?token=${lastOrder.token}` : `/orders/${lastOrder.id}`}
              className="btn btn-primary btn-sm"
            >
              View order
            </Link>
            <button
              type="button"
              onClick={() => {
                try { window.localStorage.removeItem(LAST_ORDER_KEY); } catch {}
                setLastOrder(null);
              }}
              className="btn btn-ghost btn-sm text-emerald-800"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      <header className="flex flex-col gap-4 border-b border-espresso/10 pb-8 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">Checkout Flow</p>
          <h1 className="mt-2 font-display text-4xl tracking-tight text-espresso sm:text-5xl">Your cart</h1>
          <p className="mt-3 text-sm text-espresso/60">
            {count === 0
              ? "Nothing here yet."
              : `${count} item${count === 1 ? "" : "s"} ready for checkout.`}
          </p>
        </div>
        <Link href="/menu" className="btn btn-outline w-fit">
          Continue shopping
        </Link>
      </header>

      {items.length === 0 ? (
        <div className="card mt-10 grid place-items-center px-6 py-24 text-center rounded-3xl border-espresso/5">
          <div>
            <span className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-espresso/[0.03] text-4xl mb-6">
              ☕
            </span>
            <p className="font-display text-3xl text-espresso">Your cart is empty</p>
            <p className="mt-3 text-sm text-espresso/60 max-w-sm mx-auto">
              Start with a flat white and see where the morning takes you.
            </p>
            <Link href="/menu" className="btn btn-primary mt-8 px-8 py-3">
              Browse the menu
            </Link>
          </div>
        </div>
      ) : (
        <div className="mt-10 grid gap-8 lg:grid-cols-[1.5fr_1fr] lg:items-start">
          <div className="space-y-4">
            {items.map((item) => (
              <div key={item.id} className="card flex gap-5 p-5 rounded-3xl">
                <div className="h-24 w-24 shrink-0 overflow-hidden rounded-2xl bg-espresso/[0.03]">
                  {item.image_url ? (
                    <img
                      src={item.image_url}
                      alt={item.name}
                      className="h-full w-full object-cover"
                    />
                  ) : null}
                </div>

                <div className="min-w-0 flex-1 flex flex-col justify-between">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <Link
                        href={`/menu/${item.id}`}
                        className="font-display text-xl text-espresso hover:text-coffee transition"
                      >
                        {item.name}
                      </Link>
                      <p className="mt-0.5 text-xs font-semibold uppercase tracking-wider text-espresso/40">
                        {formatCurrency(item.price)} each
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      className="text-xs font-bold uppercase tracking-wider text-espresso/40 hover:text-rose-600 transition"
                    >
                      Remove
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-4">
                    <div className="inline-flex items-center gap-1 rounded-full border border-espresso/10 bg-white p-1">
                      <button
                        type="button"
                        onClick={() => setQuantity(item.id, item.quantity - 1)}
                        className="grid h-8 w-8 place-items-center rounded-full text-espresso/60 hover:bg-espresso/[0.03] hover:text-espresso transition"
                        aria-label={`Decrease ${item.name}`}
                      >
                        −
                      </button>
                      <span className="w-8 text-center text-sm font-semibold text-espresso">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => setQuantity(item.id, item.quantity + 1)}
                        className="grid h-8 w-8 place-items-center rounded-full text-espresso/60 hover:bg-espresso/[0.03] hover:text-espresso transition"
                        aria-label={`Increase ${item.name}`}
                      >
                        +
                      </button>
                    </div>
                    <p className="font-display text-lg font-semibold text-espresso">
                      {formatCurrency(Number(item.price) * item.quantity)}
                    </p>
                  </div>
                </div>
              </div>
            ))}

            <button
              type="button"
              onClick={clear}
              className="text-xs font-bold uppercase tracking-wider text-espresso/40 hover:text-rose-600 transition pt-2"
            >
              Clear the entire cart
            </button>
          </div>

          <aside className="card p-8 rounded-3xl lg:sticky lg:top-28">
            <h2 className="font-display text-2xl text-espresso">Order summary</h2>
            <dl className="mt-6 space-y-4 text-sm">
              <div className="flex items-center justify-between">
                <dt className="text-espresso/60">Subtotal</dt>
                <dd className="font-semibold text-espresso">{formatCurrency(subtotal)}</dd>
              </div>
              <div className="flex items-center justify-between border-t border-espresso/10 pt-4 text-base">
                <dt className="font-semibold text-espresso">Estimated total</dt>
                <dd className="font-display text-3xl text-espresso">
                  {formatCurrency(subtotal)}
                </dd>
              </div>
            </dl>
            <p className="mt-3 text-xs leading-relaxed text-espresso/50">
              Final total including potential adjustments is confirmed at checkout.
            </p>
            <Link href="/checkout" className="btn btn-primary mt-8 w-full py-4 text-base shadow-lg hover:shadow-xl transition-all duration-300 ease-expo">
              Proceed to checkout
            </Link>
            <p className="mt-4 text-center text-xs text-espresso/40 tracking-wide uppercase">
              Secure dining transaction
            </p>
          </aside>
        </div>
      )}
    </div>
  );
}
