"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { OrderStatusBadge } from "@/components/order-status-badge";
import { createClient } from "@/lib/supabase/client";
import type { Order, OrderWithItems } from "@/lib/types";
import {
  ORDER_TYPE_LABELS,
  formatCurrency,
  formatDateTime,
  orderCode,
} from "@/lib/utils";

export default function OrdersPage() {
  const supabase = useMemo(() => createClient(), []);
  const [orders, setOrders] = useState<OrderWithItems[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [live, setLive] = useState(false);
  const [cancelling, setCancelling] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let channel: ReturnType<typeof supabase.channel> | null = null;

    async function load() {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!active) return;
        if (!user) {
          setLoading(false);
          return;
        }

        const { data, error: queryError } = await supabase
          .from("orders")
          .select("*, order_items(*)")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false });

        if (!active) return;
        if (queryError) throw queryError;

        setOrders((data ?? []) as OrderWithItems[]);
        setLoading(false);

        channel = supabase
          .channel(`customer-orders-${user.id}`)
          .on(
            "postgres_changes",
            {
              event: "UPDATE",
              schema: "public",
              table: "orders",
              filter: `user_id=eq.${user.id}`,
            },
            (payload) => {
              const updated = payload.new as Order;
              setOrders((prev) =>
                prev.map((order) =>
                  order.id === updated.id ? { ...order, ...updated } : order
                )
              );
            }
          )
          .subscribe((status) => {
            if (active) setLive(status === "SUBSCRIBED");
          });
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : "Could not load your orders."
        );
        setLoading(false);
      }
    }

    load();

    return () => {
      active = false;
      if (channel) supabase.removeChannel(channel);
    };
  }, [supabase]);

  async function cancelOrder(id: string) {
    if (!window.confirm("Cancel this order? This cannot be undone.")) return;

    setCancelling(id);
    try {
      const { error: updateError } = await supabase
        .from("orders")
        .update({ status: "cancelled" })
        .eq("id", id)
        .eq("status", "pending");

      if (updateError) throw updateError;

      setOrders((prev) =>
        prev.map((order) =>
          order.id === id ? { ...order, status: "cancelled" } : order
        )
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not cancel this order."
      );
    } finally {
      setCancelling(null);
    }
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <header className="flex flex-col gap-4 border-b border-espresso/10 pb-8 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">Your history</p>
          <h1 className="mt-2 font-display text-4xl tracking-tight text-espresso sm:text-5xl">My orders</h1>
          <p className="mt-3 text-sm text-espresso/60">
            Follow every order from the kitchen to your table.
          </p>
        </div>
        <div className="flex items-center gap-4">
          <span
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold tracking-wide shadow-sm transition-colors duration-300 ${
              live
                ? "bg-emerald-50 text-emerald-700 border border-emerald-100"
                : "bg-espresso/5 text-espresso/40 border border-transparent"
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                live ? "animate-pulse bg-emerald-500" : "bg-espresso/20"
              }`}
            />
            {live ? "Live updates" : "Connecting…"}
          </span>
          <Link href="/menu" className="btn btn-outline btn-sm">
            Order again
          </Link>
        </div>
      </header>

      {error && (
        <div className="mt-6 rounded-2xl border border-rose-200 bg-rose-50/50 p-4 text-sm text-rose-700 backdrop-blur-sm">
          <div className="flex items-center gap-3">
            <span className="text-lg">⚠️</span>
            <p>{error}</p>
          </div>
        </div>
      )}

      {loading ? (
        <div className="mt-10 space-y-6">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="h-48 rounded-3xl border border-espresso/5 bg-white/40 animate-pulse" />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="card mt-10 grid place-items-center px-6 py-24 text-center border-espresso/5">
          <div>
            <span className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-espresso/[0.03] text-4xl mb-6">
              🧾
            </span>
            <p className="font-display text-3xl text-espresso">No orders yet</p>
            <p className="mt-3 text-sm text-espresso/60 max-w-sm mx-auto">
              Your first coffee is only a few taps away.
            </p>
            <Link href="/menu" className="btn btn-primary mt-8 px-8 py-3">
              Browse the menu
            </Link>
          </div>
        </div>
      ) : (
        <div className="mt-10 space-y-6">
          {orders.map((order) => {
            const items = order.order_items ?? [];
            return (
              <article key={order.id} className="card overflow-hidden">
                <div className="p-6 sm:p-8">
                  <div className="flex flex-wrap items-start justify-between gap-6">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-3">
                        <h2 className="font-display text-2xl tracking-tight text-espresso">
                          {orderCode(order.id)}
                        </h2>
                        <OrderStatusBadge status={order.status} className="px-3 py-1 text-[10px] uppercase tracking-widest" />
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-espresso/50 font-medium">
                        <span>{formatDateTime(order.created_at)}</span>
                        <span className="h-1 w-1 rounded-full bg-espresso/20" />
                        <span className="text-coffee/80">{ORDER_TYPE_LABELS[order.order_type]}</span>
                        {order.table_number && (
                          <>
                            <span className="h-1 w-1 rounded-full bg-espresso/20" />
                            <span className="text-coffee/80">Table {order.table_number}</span>
                          </>
                        )}
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-display text-3xl tracking-tight text-espresso">
                        {formatCurrency(order.total)}
                      </p>
                      <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-espresso/30">
                        Total Amount
                      </p>
                    </div>
                  </div>

                  <div className="mt-8 rounded-2xl bg-espresso/[0.02] p-5">
                    <ul className="grid gap-3 sm:grid-cols-2">
                      {items.map((item) => (
                        <li
                          key={item.id}
                          className="flex items-center justify-between gap-4 text-sm"
                        >
                          <div className="flex items-center gap-3 truncate">
                            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-white font-bold text-xs text-caramel shadow-sm ring-1 ring-espresso/5">
                              {item.quantity}
                            </span>
                            <span className="truncate font-medium text-espresso/70">
                              {item.name}
                            </span>
                          </div>
                          <span className="whitespace-nowrap font-display text-espresso/50">
                            {formatCurrency(Number(item.unit_price) * item.quantity)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-espresso/5 pt-6">
                    <div className="flex flex-wrap items-center gap-3">
                      <Link
                        href={`/orders/${order.id}`}
                        className="btn btn-primary btn-sm px-6"
                      >
                        View details
                      </Link>
                      {order.status === "pending" && (
                        <button
                          type="button"
                          disabled={cancelling === order.id}
                          onClick={() => cancelOrder(order.id)}
                          className="btn btn-danger btn-sm"
                        >
                          {cancelling === order.id ? "Cancelling…" : "Cancel order"}
                        </button>
                      )}
                    </div>
                    <Link
                      href="/complaints"
                      className="text-xs font-semibold uppercase tracking-wider text-espresso/40 transition-colors hover:text-caramel"
                    >
                      Report an issue
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
