"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { OrderStatusBadge } from "@/components/order-status-badge";
import { createClient } from "@/lib/supabase/client";
import { notifyOrder } from "@/lib/notify";
import type { OrderStatus, OrderWithItems } from "@/lib/types";
import {
  ORDER_STATUS_LABELS,
  ORDER_TYPE_LABELS,
  PAYMENT_METHOD_LABELS,
  formatCurrency,
  formatDateTime,
  orderCode,
} from "@/lib/utils";

const FILTERS: Array<{ value: "all" | OrderStatus; label: string }> = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "confirmed", label: "Confirmed" },
  { value: "preparing", label: "Preparing" },
  { value: "ready", label: "Ready" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

const STATUS_OPTIONS: OrderStatus[] = [
  "pending",
  "confirmed",
  "preparing",
  "ready",
  "completed",
  "cancelled",
];

interface SalesSummary {
  todayRevenue: number;
  todayOrders: number;
  monthRevenue: number;
  monthOrders: number;
  monthAverage: number;
}

export default function ManagerPage() {
  const supabase = useMemo(() => createClient(), []);
  const [orders, setOrders] = useState<OrderWithItems[]>([]);
  const [sales, setSales] = useState<SalesSummary>({
    todayRevenue: 0,
    todayOrders: 0,
    monthRevenue: 0,
    monthOrders: 0,
    monthAverage: 0,
  });
  const [filter, setFilter] = useState<"all" | OrderStatus>("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updating, setUpdating] = useState<string | null>(null);

  const load = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);

      const monthStart = new Date();
      monthStart.setDate(1);
      monthStart.setHours(0, 0, 0, 0);

      const [orderResult, salesResult] = await Promise.all([
        supabase
          .from("orders")
          .select("*, order_items(*)")
          .order("created_at", { ascending: false })
          .limit(200),
        supabase
          .from("orders")
          .select("total, status, created_at")
          .gte("created_at", monthStart.toISOString()),
      ]);

      if (orderResult.error) {
        setError(orderResult.error.message);
      } else {
        setOrders((orderResult.data ?? []) as OrderWithItems[]);
      }

      if (!salesResult.error) {
        const todayKey = new Date().toDateString();
        let todayRevenue = 0;
        let todayOrders = 0;
        let monthRevenue = 0;
        let monthOrders = 0;

        for (const row of salesResult.data ?? []) {
          if (row.status === "cancelled") continue;
          const amount = Number(row.total ?? 0);
          monthRevenue += amount;
          monthOrders += 1;

          if (new Date(row.created_at).toDateString() === todayKey) {
            todayRevenue += amount;
            todayOrders += 1;
          }
        }

        setSales({
          todayRevenue,
          todayOrders,
          monthRevenue,
          monthOrders,
          monthAverage: monthOrders ? monthRevenue / monthOrders : 0,
        });
      }

      setLoading(false);
    },
    [supabase]
  );

  useEffect(() => {
    load();

    const channel = supabase
      .channel("manager-floor")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "orders" },
        () => load(true)
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [load, supabase]);

  async function updateStatus(orderId: string, status: OrderStatus) {
    setUpdating(orderId);
    setError(null);

    try {
      const { error: updateError } = await supabase
        .from("orders")
        .update({ status })
        .eq("id", orderId);

      if (updateError) throw updateError;

      setOrders((prev) =>
        prev.map((order) =>
          order.id === orderId ? { ...order, status } : order
        )
      );

      void notifyOrder(orderId);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not update this order."
      );
    } finally {
      setUpdating(null);
    }
  }

  const activeOrders = orders.filter((order) =>
    ["pending", "confirmed", "preparing", "ready"].includes(order.status)
  );

  const stats = [
    {
      label: "Active orders",
      value: activeOrders.length,
      detail: "Not yet delivered or cancelled",
    },
    {
      label: "In the kitchen",
      value: orders.filter((order) => order.status === "preparing").length,
      detail: "Currently being prepared",
    },
    {
      label: "Ready",
      value: orders.filter((order) => order.status === "ready").length,
      detail: "Waiting for service or pickup",
    },
    {
      label: "Completed",
      value: orders.filter((order) => order.status === "completed").length,
      detail: "Finished orders",
    },
  ];

  const filtered =
    filter === "all"
      ? orders
      : orders.filter((order) => order.status === filter);

  return (
    <div>
      <header className="flex flex-col gap-6 border-b border-espresso/10 pb-8 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1.5">
          <p className="eyebrow">Service floor</p>
          <h1 className="section-title">Floor overview</h1>
          <p className="max-w-md text-sm leading-relaxed text-espresso/60">
            Every order, live. Move tickets along and keep the floor flowing.
          </p>
        </div>
        <button
          type="button"
          onClick={() => load()}
          disabled={loading}
          className="btn btn-outline btn-sm group w-fit"
        >
          <span className={`inline-block ${loading ? "animate-spin" : "group-hover:rotate-180 transition-transform duration-500"}`}>
            ↻
          </span>
          {loading ? "Refreshing…" : "Refresh"}
        </button>
      </header>

      <section className="mt-10">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl tracking-tight">Sales summary</h2>
          <span className="badge bg-sage/10 text-sage">Current month</span>
        </div>

        <div className="mt-6 grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
          {[
            {
              label: "Revenue today",
              value: formatCurrency(sales.todayRevenue),
              detail: `${sales.todayOrders} order${
                sales.todayOrders === 1 ? "" : "s"
              } today`,
            },
            {
              label: "Today's orders",
              value: String(sales.todayOrders),
              detail: "Excluding cancellations",
            },
            {
              label: "Revenue this month",
              value: formatCurrency(sales.monthRevenue),
              detail: `${sales.monthOrders} orders this month`,
            },
            {
              label: "Average order",
              value: formatCurrency(sales.monthAverage),
              detail: "Month to date",
            },
          ].map((stat) => (
            <div key={stat.label} className="card p-6">
              <p className="label">{stat.label}</p>
              <p className="stat-value mt-2">{stat.value}</p>
              <p className="mt-2 text-xs font-medium text-espresso/40">{stat.detail}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="card border-dashed bg-white/40 p-5 hover:bg-white/60">
            <p className="label !mb-1">{stat.label}</p>
            <p className="font-display text-2xl text-espresso">{stat.value}</p>
            <p className="mt-1 text-[11px] leading-tight text-espresso/40">{stat.detail}</p>
          </div>
        ))}
      </section>

      {error && (
        <div className="mt-8 flex items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <span className="text-lg">⚠️</span>
          {error}
        </div>
      )}

      <div className="no-scrollbar mt-10 flex items-center gap-2 overflow-x-auto pb-2">
        {FILTERS.map((item) => (
          <button
            key={item.value}
            type="button"
            onClick={() => setFilter(item.value)}
            className={`whitespace-nowrap rounded-full px-4 py-2 text-xs font-semibold transition-all duration-300 ease-expo ${
              filter === item.value
                ? "bg-espresso text-cream shadow-md"
                : "bg-white/50 text-espresso/60 hover:bg-white hover:text-espresso shadow-sm"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="mt-6 grid gap-6">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="card h-48 animate-pulse bg-white/40" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="card mt-6 flex flex-col items-center justify-center px-6 py-20 text-center">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-cream">
            <span className="text-3xl">☕</span>
          </div>
          <p className="font-display text-2xl">Nothing here</p>
          <p className="mt-2 text-sm text-espresso/50">
            No orders match this status right now.
          </p>
        </div>
      ) : (
        <div className="mt-6 grid gap-6">
          {filtered.map((order) => {
            const items = order.order_items ?? [];
            return (
              <article key={order.id} className="card overflow-hidden">
                <div className="flex flex-wrap items-start justify-between gap-4 p-6">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-3">
                      <h2 className="font-display text-2xl tracking-tight">
                        {orderCode(order.id)}
                      </h2>
                      <OrderStatusBadge status={order.status} />
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-espresso/45">
                      <span className="font-medium">{formatDateTime(order.created_at)}</span>
                      <span>•</span>
                      <span className="badge bg-caramel/10 text-caramel px-2 py-0.5">{ORDER_TYPE_LABELS[order.order_type]}</span>
                      {order.table_number && (
                        <>
                          <span>•</span>
                          <span className="font-semibold text-espresso/60">Table {order.table_number}</span>
                        </>
                      )}
                      {order.phone && (
                        <>
                          <span>•</span>
                          <span>{order.phone}</span>
                        </>
                      )}
                      <span>•</span>
                      <span>{PAYMENT_METHOD_LABELS[order.payment_method]}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-display text-3xl tracking-tight text-espresso">
                      {formatCurrency(order.total)}
                    </p>
                  </div>
                </div>

                <div className="grid gap-6 border-t border-espresso/10 bg-cream/30 p-6 sm:grid-cols-[1.4fr_0.6fr]">
                  <ul className="space-y-2.5 text-sm text-espresso/75">
                    {items.map((item) => (
                      <li
                        key={item.id}
                        className="flex items-center justify-between gap-4 rounded-xl bg-white/60 px-3.5 py-2.5 shadow-sm"
                      >
                        <span className="flex items-center gap-2">
                          <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-espresso/5 font-semibold text-espresso text-xs">
                            {item.quantity}
                          </span>
                          <span className="font-medium text-espresso">{item.name}</span>
                        </span>
                        <span className="whitespace-nowrap font-medium text-espresso/60 text-xs">
                          {formatCurrency(
                            Number(item.unit_price) * item.quantity
                          )}
                        </span>
                      </li>
                    ))}
                  </ul>

                  <div className="space-y-4">
                    {order.notes && (
                      <div className="rounded-2xl border border-amber-200/60 bg-amber-50/80 p-3.5 text-xs italic leading-relaxed text-amber-900 shadow-sm">
                        <span className="font-semibold not-italic block mb-0.5 text-amber-950">Note:</span>
                        “{order.notes}”
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <label className="label">
                        Update order status
                      </label>
                      <select
                        value={order.status}
                        disabled={updating === order.id}
                        onChange={(event) =>
                          updateStatus(
                            order.id,
                            event.target.value as OrderStatus
                          )
                        }
                        className="input py-2.5 text-xs font-medium cursor-pointer"
                      >
                        {STATUS_OPTIONS.map((status) => (
                          <option key={status} value={status}>
                            {ORDER_STATUS_LABELS[status]}
                          </option>
                        ))}
                      </select>
                    </div>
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
