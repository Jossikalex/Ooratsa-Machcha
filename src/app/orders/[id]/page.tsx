"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { OrderStatusBadge } from "@/components/order-status-badge";
import { createClient } from "@/lib/supabase/client";
import type {
  Order,
  OrderStatus,
  OrderTrackingEvent,
  OrderWithItems,
  Review,
} from "@/lib/types";
import {
  ORDER_STATUS_LABELS,
  ORDER_TYPE_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  PAYMENT_STATUS_TONES,
  formatCurrency,
  formatDateTime,
  orderCode,
} from "@/lib/utils";

const BASE_FLOW: OrderStatus[] = [
  "pending",
  "confirmed",
  "preparing",
  "ready",
  "completed",
];

function Stars({ value, className = "" }: { value: number; className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-0.5 ${className}`}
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

export default function OrderDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const supabase = useMemo(() => createClient(), []);
  const [order, setOrder] = useState<OrderWithItems | null>(null);
  const [tracking, setTracking] = useState<OrderTrackingEvent[]>([]);
  const [guestToken, setGuestToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [copied, setCopied] = useState(false);

  const [userId, setUserId] = useState<string | null>(null);
  const [authorName, setAuthorName] = useState("Customer");
  const [reviews, setReviews] = useState<Record<string, Review>>({});
  const [ratings, setRatings] = useState<Record<string, number>>({});
  const [comments, setComments] = useState<Record<string, string>>({});
  const [submittingReview, setSubmittingReview] = useState<string | null>(null);
  const [reviewMessage, setReviewMessage] = useState<string | null>(null);

  const load = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      setError(null);

      const token = new URLSearchParams(window.location.search).get("token");

      try {
        if (token) {
          setGuestToken(token);
          const { data, error: rpcError } = await supabase.rpc(
            "get_guest_order",
            { p_order_id: params.id, p_token: token }
          );

          if (rpcError) throw rpcError;
          if (!data) {
            setOrder(null);
            return;
          }

          const payload = data as {
            order: Order;
            items: OrderWithItems["order_items"];
            tracking: OrderTrackingEvent[];
          };

          setOrder({ ...payload.order, order_items: payload.items });
          setTracking(payload.tracking ?? []);
          try {
            window.localStorage.setItem(
              "ella-cafe-last-order",
              JSON.stringify({
                id: params.id,
                token,
                placedAt: payload.order.created_at,
                itemCount: (payload.items ?? []).reduce((sum, i) => sum + (i.quantity || 0), 0),
                total: payload.order.total,
              })
            );
          } catch {}
        } else {
          const { data, error: queryError } = await supabase
            .from("orders")
            .select("*, order_items(*), order_tracking(*)")
            .eq("id", params.id)
            .maybeSingle();

          if (queryError) throw queryError;

          if (data) {
            const row = data as OrderWithItems & {
              order_tracking?: OrderTrackingEvent[];
            };
            setOrder(row);
            setTracking(row.order_tracking ?? []);
            try {
              window.localStorage.setItem(
                "ella-cafe-last-order",
                JSON.stringify({
                  id: params.id,
                  placedAt: row.created_at,
                  itemCount: (row.order_items ?? []).reduce((sum, i) => sum + (i.quantity || 0), 0),
                  total: row.total,
                })
              );
            } catch {}
          }
        }
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Could not load this order."
        );
      } finally {
        setLoading(false);
      }
    },
    [params.id, supabase]
  );

  useEffect(() => {
    let active = true;
    let channel: ReturnType<typeof supabase.channel> | null = null;
    let interval: ReturnType<typeof setInterval> | null = null;

    const token = new URLSearchParams(window.location.search).get("token");
    setGuestToken(token);

    async function start() {
      await load();
      if (!active || token) return;

      channel = supabase
        .channel(`order-${params.id}`)
        .on(
          "postgres_changes",
          {
            event: "UPDATE",
            schema: "public",
            table: "orders",
            filter: `id=eq.${params.id}`,
          },
          (payload) => {
            const updated = payload.new as Order;
            setOrder((prev) => (prev ? { ...prev, ...updated } : prev));
          }
        )
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "order_tracking",
            filter: `order_id=eq.${params.id}`,
          },
          (payload) => {
            const event = payload.new as OrderTrackingEvent;
            setTracking((prev) =>
              prev.some((item) => item.id === event.id)
                ? prev
                : [...prev, event]
            );
          }
        )
        .subscribe();
    }

    start();

    if (token) {
      // Guests cannot subscribe (RLS), so poll for status changes instead.
      interval = setInterval(() => {
        if (active) load(true);
      }, 15_000);
    }

    return () => {
      active = false;
      if (channel) supabase.removeChannel(channel);
      if (interval) clearInterval(interval);
    };
  }, [load, params.id, supabase]);

  useEffect(() => {
    let active = true;

    async function loadReviews() {
      if (!order || order.status !== "completed" || guestToken) return;

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!active || !user) return;
      setUserId(user.id);

      const [profileResult, reviewResult] = await Promise.all([
        supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle(),
        supabase.from("reviews").select("*").eq("order_id", order.id),
      ]);

      if (!active) return;

      if (profileResult.data?.full_name) {
        setAuthorName(profileResult.data.full_name as string);
      }

      const map: Record<string, Review> = {};
      (reviewResult.data ?? []).forEach((row) => {
        const review = row as Review;
        map[review.food_id] = review;
      });
      setReviews(map);
    }

    loadReviews();

    return () => {
      active = false;
    };
  }, [order, guestToken, supabase]);

  async function cancelOrder() {
    if (!order) return;
    if (!window.confirm("Cancel this order? This cannot be undone.")) return;

    setCancelling(true);
    setError(null);

    try {
      if (guestToken) {
        const { data, error: rpcError } = await supabase.rpc(
          "cancel_guest_order",
          { p_order_id: order.id, p_token: guestToken }
        );

        if (rpcError) throw rpcError;
        if (!data) {
          throw new Error("This order can no longer be cancelled.");
        }
      } else {
        const { error: updateError } = await supabase
          .from("orders")
          .update({ status: "cancelled" })
          .eq("id", order.id)
          .eq("status", "pending");

        if (updateError) throw updateError;
      }

      setOrder({ ...order, status: "cancelled" });
      await load(true);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not cancel this order."
      );
    } finally {
      setCancelling(false);
    }
  }

  async function submitReview(foodId: string) {
    if (!order || !userId) return;

    setSubmittingReview(foodId);
    setReviewMessage(null);

    try {
      const { data, error: insertError } = await supabase
        .from("reviews")
        .insert({
          order_id: order.id,
          user_id: userId,
          food_id: foodId,
          rating: ratings[foodId] ?? 5,
          comment: (comments[foodId] ?? "").trim() || null,
          author_name: authorName,
        })
        .select("*")
        .single();

      if (insertError) throw insertError;

      setReviews((prev) => ({ ...prev, [foodId]: data as Review }));
    } catch (err) {
      setReviewMessage(
        err instanceof Error ? err.message : "Could not save your review."
      );
    } finally {
      setSubmittingReview(null);
    }
  }

  async function copyTrackingLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="card h-56 animate-pulse bg-white/60" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-16 text-center sm:px-6">
        <p className="eyebrow">Order</p>
        <h1 className="mt-3 font-display text-4xl">Order not found</h1>
        <p className="mt-3 text-sm text-espresso/55">
          This order does not exist, or the tracking link is no longer valid.
        </p>
        {error && <p className="mt-2 text-xs text-rose-600">{error}</p>}
        <Link href="/menu" className="btn btn-primary mt-6">
          Back to the menu
        </Link>
      </div>
    );
  }

  const flow = BASE_FLOW;
  const currentIndex = flow.indexOf(order.status);
  const items = order.order_items ?? [];
  const reviewableItems = items.filter(
    (item, index) =>
      !!item.food_id &&
      items.findIndex((other) => other.food_id === item.food_id) === index
  );
  const paymentStatus = order.payment_status ?? "unpaid";

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        href={guestToken ? "/menu" : "/orders"}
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
        {guestToken ? "Back to the menu" : "All orders"}
      </Link>

      {guestToken && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3">
          <div>
            <p className="text-sm font-semibold text-amber-900">
              Guest order — save this page
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-amber-800/80">
              This private link is the only way back to your order. Bookmark it
              or copy it somewhere safe.
            </p>
          </div>
          <button
            type="button"
            onClick={copyTrackingLink}
            className="btn btn-outline btn-sm"
          >
            {copied ? "Copied Γ£ô" : "Copy link"}
          </button>
        </div>
      )}

      <header className="mt-5 flex flex-wrap items-start justify-between gap-4 border-b border-espresso/10 pb-6">
        <div>
          <p className="eyebrow">Order {orderCode(order.id)}</p>
          <h1 className="mt-2 font-display text-4xl tracking-tight">
            {ORDER_TYPE_LABELS[order.order_type]}
            {order.table_number ? ` ┬╖ Table ${order.table_number}` : ""}
          </h1>
          <p className="mt-2 text-sm text-espresso/50">
            Placed {formatDateTime(order.created_at)}
            {order.guest_name ? ` ┬╖ ${order.guest_name}` : ""}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <OrderStatusBadge status={order.status} className="px-3 py-1.5" />
          <span className={`badge px-3 py-1.5 ${PAYMENT_STATUS_TONES[paymentStatus]}`}>
            {PAYMENT_STATUS_LABELS[paymentStatus]}
          </span>
        </div>
      </header>

      {order.status === "cancelled" ? (
        <div className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4">
          <p className="font-semibold text-rose-800">This order was cancelled</p>
          <p className="mt-1 text-sm text-rose-700">
            Nothing was charged. You can place a new order whenever you are
            ready.
          </p>
        </div>
      ) : (
        <section className="card mt-6 p-5">
          <h2 className="font-display text-2xl">Order status</h2>
          <ol className="mt-5 space-y-0">
            {flow.map((status, index) => {
              const reached = index <= currentIndex;
              const isLast = index === flow.length - 1;
              return (
                <li key={status} className="flex gap-4">
                  <div className="flex flex-col items-center">
                    <span
                      className={`grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 text-[10px] font-bold ${
                        reached
                          ? "border-caramel bg-caramel text-white"
                          : "border-espresso/15 bg-white text-espresso/30"
                      }`}
                    >
                      {reached ? "Γ£ô" : index + 1}
                    </span>
                    {!isLast && (
                      <span
                        className={`my-1 h-7 w-0.5 ${
                          index < currentIndex ? "bg-caramel" : "bg-espresso/10"
                        }`}
                      />
                    )}
                  </div>
                  <div className={isLast ? "pb-0" : "pb-5"}>
                    <p
                      className={`text-sm font-semibold ${
                        reached ? "text-espresso" : "text-espresso/40"
                      }`}
                    >
                      {ORDER_STATUS_LABELS[status]}
                    </p>
                    {status === order.status && (
                      <p className="mt-0.5 text-xs text-caramel">
                        Current status
                      </p>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>

          {tracking.length > 0 && (
            <div className="mt-6 border-t border-espresso/10 pt-4">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-espresso/45">
                History
              </h3>
              <ul className="mt-3 space-y-2">
                {[...tracking]
                  .sort(
                    (a, b) =>
                      new Date(a.created_at).getTime() -
                      new Date(b.created_at).getTime()
                  )
                  .map((event) => (
                    <li
                      key={event.id}
                      className="flex items-start justify-between gap-4 text-sm"
                    >
                      <div>
                        <p className="font-medium text-espresso/80">
                          {ORDER_STATUS_LABELS[event.status]}
                          {event.note ? (
                            <span className="font-normal text-espresso/45">
                              {" "}
                              ┬╖ {event.note}
                            </span>
                          ) : null}
                        </p>
                      </div>
                      <span className="whitespace-nowrap text-xs text-espresso/40">
                        {formatDateTime(event.created_at)}
                      </span>
                    </li>
                  ))}
              </ul>
            </div>
          )}
        </section>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.3fr_0.7fr] lg:items-start">
        <section className="card p-5">
          <h2 className="font-display text-2xl">Items</h2>
          <ul className="mt-4 divide-y divide-espresso/10">
            {items.map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between gap-4 py-3 text-sm"
              >
                <div>
                  <p className="font-medium">{item.name}</p>
                  <p className="text-xs text-espresso/45">
                    {item.quantity} ├ù {formatCurrency(item.unit_price)}
                  </p>
                </div>
                <p className="font-semibold">
                  {formatCurrency(Number(item.unit_price) * item.quantity)}
                </p>
              </li>
            ))}
          </ul>

          <dl className="mt-3 space-y-2 border-t border-espresso/10 pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-espresso/55">Subtotal</dt>
              <dd>{formatCurrency(order.subtotal)}</dd>
            </div>
            <div className="flex items-center justify-between border-t border-espresso/10 pt-3">
              <dt className="font-semibold">Total</dt>
              <dd className="font-display text-2xl">
                {formatCurrency(order.total)}
              </dd>
            </div>
          </dl>
        </section>

        <aside className="space-y-4">
          <section className="card p-5">
            <h2 className="font-display text-xl">Details</h2>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-espresso/50">Type</dt>
                <dd className="text-right font-medium">
                  {ORDER_TYPE_LABELS[order.order_type]}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-espresso/50">Payment</dt>
                <dd className="text-right font-medium">
                  {PAYMENT_METHOD_LABELS[order.payment_method]}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-espresso/50">Payment status</dt>
                <dd className="text-right font-medium">
                  {PAYMENT_STATUS_LABELS[paymentStatus]}
                </dd>
              </div>
              {order.payment_reference && (
                <div className="flex justify-between gap-4">
                  <dt className="text-espresso/50">Reference</dt>
                  <dd className="text-right font-medium">
                    {order.payment_reference}
                  </dd>
                </div>
              )}
              {order.table_number && (
                <div className="flex justify-between gap-4">
                  <dt className="text-espresso/50">Table</dt>
                  <dd className="text-right font-medium">{order.table_number}</dd>
                </div>
              )}
              {order.phone && (
                <div className="flex justify-between gap-4">
                  <dt className="text-espresso/50">Phone</dt>
                  <dd className="text-right font-medium">{order.phone}</dd>
                </div>
              )}
{order.notes && (
                <div>
                  <dt className="text-espresso/50">Notes</dt>
                  <dd className="mt-1 italic leading-relaxed text-espresso/70">
                    “{order.notes}”
                  </dd>
                </div>
              )}
            </dl>
          </section>

          {order.status === "pending" && (
            <button
              type="button"
              disabled={cancelling}
              onClick={cancelOrder}
              className="btn btn-danger w-full"
            >
              {cancelling ? "Cancelling…" : "Cancel order"}
            </button>
          )}

          {guestToken ? (
            <Link href="/contact" className="btn btn-outline w-full">
              Need help with this order?
            </Link>
          ) : (
            <Link href="/complaints" className="btn btn-outline w-full">
              Report an issue
            </Link>
          )}
        </aside>
      </div>

      {order.status === "completed" && !guestToken && (
        <section className="card mt-6 p-5">
          <h2 className="font-display text-2xl">Rate your dishes</h2>
          <p className="mt-1 text-sm text-espresso/50">
            Your feedback helps the kitchen and shows on the menu.
          </p>

          {!userId ? (
            <p className="mt-4 rounded-xl bg-espresso/5 px-4 py-3 text-sm text-espresso/60">
              Sign in to leave a review.
            </p>
          ) : (
            <div className="mt-5 space-y-5">
              {reviewableItems.map((item) => {
                const foodId = item.food_id as string;
                const existing = reviews[foodId];
                const draftRating = ratings[foodId] ?? 5;

                return (
                  <div
                    key={foodId}
                    className="rounded-2xl border border-espresso/10 bg-white/60 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-medium">{item.name}</p>
                      {existing && <Stars value={existing.rating} />}
                    </div>

                    {existing ? (
                      <p className="mt-1 text-xs text-espresso/50">
                        Thanks for reviewing this dish
                        {existing.comment ? ` — “${existing.comment}”` : "."}
                      </p>
                    ) : (
                      <div className="mt-3 space-y-2">
                        <div className="flex items-center gap-1">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button
                              key={star}
                              type="button"
                              onClick={() =>
                                setRatings((prev) => ({
                                  ...prev,
                                  [foodId]: star,
                                }))
                              }
                              className="p-0.5"
                              aria-label={`${star} star${star === 1 ? "" : "s"}`}
                            >
                              <svg
                                viewBox="0 0 20 20"
                                className={`h-6 w-6 ${
                                  star <= draftRating
                                    ? "text-caramel"
                                    : "text-espresso/15"
                                }`}
                                fill="currentColor"
                                aria-hidden="true"
                              >
                                <path d="M10 1.6l2.5 5.1 5.6.8-4 3.9.9 5.6-5-2.6-5 2.6.9-5.6-4-3.9 5.6-.8z" />
                              </svg>
                            </button>
                          ))}
                          <span className="ml-2 text-xs text-espresso/45">
                            {draftRating}/5
                          </span>
                        </div>

                        <textarea
                          rows={2}
                          value={comments[foodId] ?? ""}
                          onChange={(event) =>
                            setComments((prev) => ({
                              ...prev,
                              [foodId]: event.target.value,
                            }))
                          }
                          placeholder="What did you think? (optional)"
                          className="input resize-none text-sm"
                        />

                        <button
                          type="button"
                          disabled={submittingReview === foodId}
                          onClick={() => submitReview(foodId)}
                          className="btn btn-primary btn-sm"
                        >
                          {submittingReview === foodId
                            ? "Saving…"
                            : "Submit review"}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {reviewMessage && (
            <p className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {reviewMessage}
            </p>
          )}
        </section>
      )}

      {error && (
        <p className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </p>
      )}
    </div>
  );
}

