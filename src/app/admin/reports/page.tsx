"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { OrderWithItems, OrderType } from "@/lib/types";
import {
  ORDER_TYPE_LABELS,
  PAYMENT_METHOD_LABELS,
  endOfDayIso,
  formatCurrency,
  formatDate,
  orderCode,
  startOfDayIso,
  toDateInput,
} from "@/lib/utils";

export default function AdminReportsPage() {
  const supabase = useMemo(() => createClient(), []);
  const [start, setStart] = useState(() => {
    const date = new Date();
    date.setDate(date.getDate() - 29);
    return toDateInput(date);
  });
  const [end, setEnd] = useState(() => toDateInput(new Date()));
  const [orders, setOrders] = useState<OrderWithItems[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);

    if (new Date(start) > new Date(end)) {
      setError("The start date must be before the end date.");
      setOrders([]);
      setLoading(false);
      return;
    }

    const { data, error: queryError } = await supabase
      .from("orders")
      .select("*, order_items(*)")
      .gte("created_at", startOfDayIso(start))
      .lte("created_at", endOfDayIso(end))
      .neq("status", "cancelled")
      .order("created_at", { ascending: true });

    if (queryError) setError(queryError.message);
    else setOrders((data ?? []) as OrderWithItems[]);

    setLoading(false);
  }, [supabase, start, end]);

  useEffect(() => {
    load();
  }, [load]);

  const summary = useMemo(() => {
    const revenue = orders.reduce((sum, order) => sum + Number(order.total), 0);
    const itemsSold = orders.reduce(
      (sum, order) =>
        sum +
        (order.order_items ?? []).reduce(
          (quantity, item) => quantity + item.quantity,
          0
        ),
      0
    );
    const average = orders.length ? revenue / orders.length : 0;

    const topMap = new Map<string, { quantity: number; revenue: number }>();
    for (const order of orders) {
      for (const item of order.order_items ?? []) {
        const current = topMap.get(item.name) ?? { quantity: 0, revenue: 0 };
        current.quantity += item.quantity;
        current.revenue += Number(item.unit_price) * item.quantity;
        topMap.set(item.name, current);
      }
    }

    const topItems = Array.from(topMap.entries())
      .map(([name, value]) => ({ name, ...value }))
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 6);

    const typeCounts: Record<OrderType, number> = {
      dine_in: 0,
      takeaway: 0,
    };
    for (const order of orders) {
      typeCounts[order.order_type] += 1;
    }

    return { revenue, itemsSold, average, topItems, typeCounts };
  }, [orders]);

  const daily = useMemo(() => {
    const buckets = new Map<string, { revenue: number; orders: number }>();
    for (const order of orders) {
      const key = order.created_at.slice(0, 10);
      const current = buckets.get(key) ?? { revenue: 0, orders: 0 };
      current.revenue += Number(order.total);
      current.orders += 1;
      buckets.set(key, current);
    }

    const rows: Array<{ key: string; revenue: number; orders: number }> = [];
    const cursor = new Date(`${start}T00:00:00Z`);
    const last = new Date(`${end}T00:00:00Z`);

    if (Number.isNaN(cursor.getTime()) || Number.isNaN(last.getTime())) {
      return rows;
    }

    while (cursor <= last && rows.length < 370) {
      const key = cursor.toISOString().slice(0, 10);
      const bucket = buckets.get(key);
      rows.push({
        key,
        revenue: bucket?.revenue ?? 0,
        orders: bucket?.orders ?? 0,
      });
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }

    return rows;
  }, [orders, start, end]);

  const maxDailyRevenue = Math.max(...daily.map((row) => row.revenue), 1);
  const totalTypeOrders = orders.length || 1;

  function downloadCsv() {
    const header = [
      "Order",
      "Placed",
      "Type",
      "Status",
      "Payment",
      "Items",
      "Total (ETB)",
    ];

    const rows = orders.map((order) => {
      const items = order.order_items ?? [];
      return [
        orderCode(order.id),
        new Date(order.created_at).toISOString(),
        ORDER_TYPE_LABELS[order.order_type],
        order.status,
        PAYMENT_METHOD_LABELS[order.payment_method],
        String(items.reduce((sum, item) => sum + item.quantity, 0)),
        Number(order.total).toFixed(2),
      ];
    });

    const csv = [header, ...rows]
      .map((row) =>
        row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")
      )
      .join("\r\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `ella-cafe-sales-${start}-to-${end}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  return (
    <div>
      <header className="flex flex-col gap-4 border-b border-espresso/10 pb-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="eyebrow">Insights</p>
            <h1 className="mt-2 font-display text-4xl tracking-tight">Reports</h1>
            <p className="mt-2 text-sm text-espresso/55">
              Revenue, top sellers and order mix for the selected period.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={downloadCsv}
              disabled={loading || orders.length === 0}
              className="btn btn-primary btn-sm w-fit"
            >
              Download CSV
            </button>
            <button
              type="button"
              onClick={load}
              disabled={loading}
              className="btn btn-outline btn-sm w-fit"
            >
              {loading ? "Refreshing…" : "Refresh"}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label htmlFor="start" className="label">
              From
            </label>
            <input
              id="start"
              type="date"
              value={start}
              max={end}
              onChange={(event) => setStart(event.target.value)}
              className="input w-auto py-2"
            />
          </div>
          <div>
            <label htmlFor="end" className="label">
              To
            </label>
            <input
              id="end"
              type="date"
              value={end}
              min={start}
              max={toDateInput(new Date())}
              onChange={(event) => setEnd(event.target.value)}
              className="input w-auto py-2"
            />
          </div>
        </div>
      </header>

      {error && (
        <p className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </p>
      )}

      <section className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: "Gross revenue",
            value: formatCurrency(summary.revenue),
            detail: `${orders.length} orders`,
          },
          {
            label: "Average order",
            value: formatCurrency(summary.average),
            detail: "Excluding cancellations",
          },
          {
            label: "Items sold",
            value: String(summary.itemsSold),
            detail: "Across all orders",
          },
          {
            label: "Days in range",
            value: String(daily.length),
            detail: `${formatDate(`${start}T12:00:00`)} → ${formatDate(
              `${end}T12:00:00`
            )}`,
          },
        ].map((stat) => (
          <div key={stat.label} className="card p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-espresso/45">
              {stat.label}
            </p>
            <p className="stat-value mt-2">{stat.value}</p>
            <p className="mt-1 truncate text-xs text-espresso/45">
              {stat.detail}
            </p>
          </div>
        ))}
      </section>

      {loading ? (
        <div className="mt-6 grid gap-4 lg:grid-cols-3">
          <div className="card h-80 animate-pulse bg-white/60 lg:col-span-2" />
          <div className="card h-80 animate-pulse bg-white/60" />
        </div>
      ) : orders.length === 0 ? (
        <div className="card mt-6 px-6 py-16 text-center">
          <p className="font-display text-2xl">No orders in this period</p>
          <p className="mt-2 text-sm text-espresso/50">
            Try a wider date range, or wait for the next coffee rush.
          </p>
        </div>
      ) : (
        <>
          <div className="mt-6 grid gap-4 lg:grid-cols-3">
            <section className="card p-5 lg:col-span-2">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl">Revenue by day</h2>
                <span className="text-xs text-espresso/40">
                  Peak {formatCurrency(maxDailyRevenue)}
                </span>
              </div>

              <div className="no-scrollbar mt-4 max-h-80 space-y-2 overflow-y-auto pr-1">
                {[...daily].reverse().map((row) => (
                  <div
                    key={row.key}
                    className="grid grid-cols-[4.5rem_1fr_5rem] items-center gap-3 text-xs"
                  >
                    <span className="text-espresso/50">
                      {formatDate(`${row.key}T12:00:00`).replace(", 2026", "")}
                    </span>
                    <div className="h-2.5 overflow-hidden rounded-full bg-espresso/5">
                      <div
                        className="h-full rounded-full bg-caramel/80"
                        style={{
                          width: `${Math.max(
                            (row.revenue / maxDailyRevenue) * 100,
                            row.revenue > 0 ? 3 : 0
                          )}%`,
                        }}
                      />
                    </div>
                    <span className="text-right font-medium text-espresso/70">
                      {formatCurrency(row.revenue)}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            <section className="card p-5">
              <h2 className="font-display text-xl">order mix</h2>
              <div className="mt-4 space-y-4">
                {(Object.keys(summary.typeCounts) as OrderType[]).map((type) => {
                  const count = summary.typeCounts[type];
                  const percentage = Math.round(
                    (count / totalTypeOrders) * 100
                  );
                  return (
                    <div key={type}>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-espresso/65">
                          {ORDER_TYPE_LABELS[type]}
                        </span>
                        <span className="font-semibold">
                          {count} · {percentage}%
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-espresso/5">
                        <div
                          className="h-full rounded-full bg-espresso/60"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-6 border-t border-espresso/10 pt-4">
                <p className="text-xs uppercase tracking-wide text-espresso/45">
                  Busiest day
                </p>
                <p className="mt-1 font-display text-xl">
                  {(() => {
                    const best = [...daily].sort(
                      (a, b) => b.revenue - a.revenue
                    )[0];
                    return best && best.revenue > 0
                      ? formatDate(`${best.key}T12:00:00`)
                      : "—";
                  })()}
                </p>
              </div>
            </section>
          </div>

          <section className="card mt-4 overflow-hidden">
            <div className="border-b border-espresso/10 px-5 py-4">
              <h2 className="font-display text-xl">Top sellers</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px]">
                <thead className="bg-espresso/[0.03]">
                  <tr>
                    <th className="table-head">Item</th>
                    <th className="table-head text-right">Quantity sold</th>
                    <th className="table-head text-right">Revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-espresso/10">
                  {summary.topItems.map((item, index) => (
                    <tr key={item.name} className="hover:bg-espresso/[0.02]">
                      <td className="table-cell">
                        <span className="mr-2 inline-grid h-6 w-6 place-items-center rounded-full bg-espresso/5 text-xs font-semibold">
                          {index + 1}
                        </span>
                        {item.name}
                      </td>
                      <td className="table-cell text-right font-semibold">
                        {item.quantity}
                      </td>
                      <td className="table-cell text-right">
                        {formatCurrency(item.revenue)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
