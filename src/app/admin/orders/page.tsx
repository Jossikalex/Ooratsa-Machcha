"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { OrderStatusBadge } from "@/components/order-status-badge";
import { createClient } from "@/lib/supabase/client";
import type { OrderStatus, OrderWithItems } from "@/lib/types";
import {
  ORDER_TYPE_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  PAYMENT_STATUS_TONES,
  formatCurrency,
  formatDateTime,
  orderCode,
} from "@/lib/utils";

type AdminOrderRow = OrderWithItems & {
  profiles?: { full_name: string | null; email: string | null } | null;
};

const STATUS_FILTERS: Array<{ value: "all" | OrderStatus; label: string }> = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "confirmed", label: "Confirmed" },
  { value: "preparing", label: "Preparing" },
  { value: "ready", label: "Ready" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

export default function AdminOrdersPage() {
  const supabase = useMemo(() => createClient(), []);
  const [orders, setOrders] = useState<AdminOrderRow[]>([]);
  const [filter, setFilter] = useState<"all" | OrderStatus>("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [paymentBusyId, setPaymentBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);

    const { data, error: queryError } = await supabase
      .from("orders")
      .select("*, order_items(*), profiles(full_name, email)")
      .order("created_at", { ascending: false })
      .limit(200);

    if (queryError) setError(queryError.message);
    else setOrders((data ?? []) as AdminOrderRow[]);

    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    load();
  }, [load]);

  async function markPaid(orderId: string) {
    setPaymentBusyId(orderId);
    setError(null);

    const { error: updateError } = await supabase
      .from("orders")
      .update({ payment_status: "paid" })
      .eq("id", orderId);

    if (updateError) {
      setError(updateError.message);
    } else {
      setOrders((prev) =>
        prev.map((order) =>
          order.id === orderId
            ? { ...order, payment_status: "paid" as const }
            : order
        )
      );
    }

    setPaymentBusyId(null);
  }

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();

    return orders.filter((order) => {
      const matchesStatus =
        filter === "all" || order.status === filter;

      if (!matchesStatus) return false;
      if (!term) return true;

      const customer = order.profiles?.full_name ?? order.guest_name ?? "";
      const email = order.profiles?.email ?? order.guest_email ?? "";

      return (
        order.id.toLowerCase().includes(term) ||
        customer.toLowerCase().includes(term) ||
        email.toLowerCase().includes(term) ||
        (order.phone ?? "").toLowerCase().includes(term) ||
        (order.table_number ?? "").toLowerCase().includes(term) ||
        (order.payment_reference ?? "").toLowerCase().includes(term)
      );
    });
  }, [orders, filter, search]);

  return (
    <div>
      <header className="flex flex-col gap-3 border-b border-espresso/10 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">All activity</p>
          <h1 className="mt-2 font-display text-4xl tracking-tight">Orders</h1>
          <p className="mt-2 max-w-xl text-sm text-espresso/55">
            Every dine-in and takeaway order across the café. Open an order to see its full detail.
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

      {error && (
        <p className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </p>
      )}

      <div className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
          {STATUS_FILTERS.map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => setFilter(item.value)}
              className={`whitespace-nowrap rounded-full border px-3.5 py-2 text-xs font-semibold transition ${
                filter === item.value
                  ? "border-espresso bg-espresso text-cream"
                  : "border-espresso/15 bg-white/70 text-espresso/60 hover:border-espresso/35"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="w-full lg:max-w-xs">
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search order, customer or phone…"
            className="input py-2 text-xs"
            aria-label="Search orders"
          />
        </div>
      </div>

      <section className="card mt-4 overflow-hidden">
        <div className="flex items-center justify-between border-b border-espresso/10 px-5 py-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-espresso/45">
            {filtered.length} order{filtered.length === 1 ? "" : "s"}
          </p>
          <p className="text-xs text-espresso/40">Latest 200</p>
        </div>

        {loading ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 6 }).map((_, index) => (
              <div
                key={index}
                className="h-12 animate-pulse rounded-xl bg-espresso/5"
              />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <p className="px-5 py-12 text-center text-sm text-espresso/50">
            No orders match those filters.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px]">
              <thead className="bg-espresso/[0.03]">
                <tr>
                  <th className="table-head">Order</th>
                  <th className="table-head">Customer</th>
                  <th className="table-head">Placed</th>
                  <th className="table-head">Type</th>
                  <th className="table-head">Items</th>
                  <th className="table-head">Payment</th>
                  <th className="table-head">Status</th>
                  <th className="table-head text-right">Total</th>
                  <th className="table-head text-right">Open</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-espresso/10">
                {filtered.map((order) => {
                  const items = order.order_items ?? [];
                  const quantity = items.reduce(
                    (sum, item) => sum + item.quantity,
                    0
                  );

                  return (
                    <tr key={order.id} className="hover:bg-espresso/[0.02]">
                      <td className="table-cell font-semibold">
                        {orderCode(order.id)}
                      </td>
                      <td className="table-cell">
                        <p className="font-medium">
                          {order.profiles?.full_name ||
                            order.guest_name ||
                            "Guest"}
                        </p>
                        <p className="text-xs text-espresso/45">
                          {order.profiles?.email ??
                            order.guest_email ??
                            order.phone ??
                            "—"}
                        </p>
                      </td>
                      <td className="table-cell text-espresso/55">
                        {formatDateTime(order.created_at)}
                      </td>
                      <td className="table-cell text-espresso/55">
                        <p>
                          {ORDER_TYPE_LABELS[order.order_type]}
                          {order.table_number
                            ? ` · Table ${order.table_number}`
                            : ""}
                        </p>
                      </td>
                      <td className="table-cell text-espresso/55">
                        {quantity} item{quantity === 1 ? "" : "s"}
                      </td>
                      <td className="table-cell text-espresso/55">
                        <p>{PAYMENT_METHOD_LABELS[order.payment_method]}</p>
                        <span
                          className={`badge mt-1 ${
                            PAYMENT_STATUS_TONES[order.payment_status]
                          }`}
                        >
                          {PAYMENT_STATUS_LABELS[order.payment_status]}
                        </span>
                        {order.payment_reference && (
                          <p className="mt-1 text-[11px] text-espresso/40">
                            Ref {order.payment_reference}
                          </p>
                        )}
                        {order.payment_status !== "paid" &&
                          order.status !== "cancelled" && (
                            <button
                              type="button"
                              disabled={paymentBusyId === order.id}
                              onClick={() => markPaid(order.id)}
                              className="mt-1.5 block text-[11px] font-semibold text-coffee hover:underline disabled:opacity-50"
                            >
                              {paymentBusyId === order.id
                                ? "Saving…"
                                : "Mark paid"}
                            </button>
                          )}
                      </td>
                      <td className="table-cell">
                        <OrderStatusBadge status={order.status} />
                      </td>
                      <td className="table-cell text-right font-semibold">
                        {formatCurrency(order.total)}
                      </td>
                      <td className="table-cell text-right">
                        <Link
                          href={`/orders/${order.id}`}
                          className="text-xs font-semibold text-coffee hover:underline"
                        >
                          View →
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <p className="mt-3 text-xs text-espresso/40">
        Statuses update live for customers and staff.
      </p>
    </div>
  );
}
