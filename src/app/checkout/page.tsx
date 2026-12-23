"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { useCart } from "@/lib/cart-context";
import { createClient } from "@/lib/supabase/client";
import type { OrderType, PaymentMethod } from "@/lib/types";
import {
  ORDER_TYPE_LABELS,
  PAYMENT_METHOD_HINTS,
  PAYMENT_METHOD_LABELS,
  formatCurrency,
} from "@/lib/utils";

const orderTypes: Array<{
  value: OrderType;
  title: string;
  description: string;
}> = [
  {
    value: "dine_in",
    title: "Dine in",
    description: "We bring it to your table.",
  },
  {
    value: "takeaway",
    title: "Takeaway",
    description: "Pick it up at the counter.",
  },
];

const paymentMethods: PaymentMethod[] = ["cash", "cbe_birr", "telebirr"];

export default function CheckoutPage() {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const { items, subtotal, clear } = useCart();

  const [orderType, setOrderType] = useState<OrderType>("dine_in");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cash");
  const [tableNumber, setTableNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [paymentReference, setPaymentReference] = useState("");
  const [guestName, setGuestName] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [user, setUser] = useState<User | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const {
          data: { user: currentUser },
        } = await supabase.auth.getUser();

        if (!active) return;
        if (!currentUser) {
          setAuthChecked(true);
          return;
        }

        setUser(currentUser);

        const { data } = await supabase
          .from("profiles")
          .select("phone, full_name")
          .eq("id", currentUser.id)
          .maybeSingle();

        if (!active) return;
        if (data?.phone) setPhone(data.phone as string);
        if (data?.full_name) setGuestName(data.full_name as string);
      } catch {
        // The form still works; the user can type their details.
      } finally {
        if (active) setAuthChecked(true);
      }
    })();
    return () => {
      active = false;
    };
  }, [supabase]);

  const total = Math.round(subtotal * 100) / 100;

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (items.length === 0) {
      setError("Your cart is empty. Add something from the menu first.");
      return;
    }

    if (!authChecked) {
      setError("One moment — we are checking your account.");
      return;
    }

    if (!user && !guestName.trim()) {
      setError("Please add your name so we know whose order this is.");
      return;
    }

    if (orderType === "dine_in" && !tableNumber.trim()) {
      setError("Please add your table number for dine-in orders.");
      return;
    }

    if (!phone.trim()) {
      setError("Please add a phone number so we can reach you.");
      return;
    }

    setLoading(true);

    try {
      // Guests use a security-definer RPC, which re-prices the cart on the
      // server and returns an unguessable token for live tracking.
      if (!user) {
        const { data, error: rpcError } = await supabase.rpc(
          "create_guest_order",
          {
            p_order: {
              order_type: orderType,
              payment_method: paymentMethod,
              table_number:
                orderType === "dine_in" ? tableNumber.trim() : null,
              phone: phone.trim(),
              notes: notes.trim() || null,
              payment_reference: paymentReference.trim() || null,
              guest_name: guestName.trim(),
              guest_email: guestEmail.trim() || null,
            },
            p_items: items.map((item) => ({
              food_id: item.id,
              quantity: item.quantity,
            })),
          }
        );

        if (rpcError) throw rpcError;

        const row = (Array.isArray(data) ? data[0] : data) as
          | { order_id?: string; access_token?: string }
          | null;

        if (!row?.order_id || !row.access_token) {
          throw new Error("The order could not be created.");
        }

        try {
          window.localStorage.setItem(
            "ella-cafe-last-order",
            JSON.stringify({
              id: row.order_id,
              token: row.access_token,
              placedAt: new Date().toISOString(),
              itemCount: items.reduce((sum, i) => sum + i.quantity, 0),
              total,
            })
          );
        } catch {
          // Ignore storage errors; the redirect still works.
        }

        clear();
        router.push(`/orders/${row.order_id}?token=${row.access_token}`);
        router.refresh();
        return;
      }

      const { data: order, error: orderError } = await supabase
        .from("orders")
        .insert({
          user_id: user.id,
          status: "pending",
          order_type: orderType,
          table_number: orderType === "dine_in" ? tableNumber.trim() : null,
          phone: phone.trim() || null,
          notes: notes.trim() || null,
          payment_method: paymentMethod,
          payment_status: paymentMethod === "cash" ? "unpaid" : "pending",
          payment_reference: paymentReference.trim() || null,
          subtotal,
          total,
        })
        .select("id")
        .single();

      if (orderError) throw orderError;
      if (!order) throw new Error("The order could not be created.");

      const { error: itemsError } = await supabase.from("order_items").insert(
        items.map((item) => ({
          order_id: order.id,
          food_id: item.id,
          name: item.name,
          unit_price: item.price,
          quantity: item.quantity,
        }))
      );

      if (itemsError) throw itemsError;

      try {
        window.localStorage.setItem(
          "ella-cafe-last-order",
          JSON.stringify({
            id: order.id,
            placedAt: new Date().toISOString(),
            itemCount: items.reduce((sum, i) => sum + i.quantity, 0),
            total,
          })
        );
      } catch {
        // Ignore storage errors; the redirect still works.
      }

      clear();
      router.push(`/orders/${order.id}`);
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while placing your order."
      );
    } finally {
      setLoading(false);
    }
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-20 text-center sm:px-6">
        <p className="eyebrow">Checkout</p>
        <h1 className="mt-3 font-display text-4xl text-espresso">Your cart is empty</h1>
        <p className="mt-3 text-sm text-espresso/60 max-w-sm mx-auto">
          Add a few things from the menu, then come back here.
        </p>
        <Link href="/menu" className="btn btn-primary mt-8 px-8 py-3">
          Browse the menu
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <header className="border-b border-espresso/10 pb-8">
        <p className="eyebrow">Checkout Flow</p>
        <h1 className="mt-2 font-display text-4xl tracking-tight text-espresso sm:text-5xl">
          How would you like it?
        </h1>
        <p className="mt-3 text-sm text-espresso/60">
          Choose dine-in or takeaway, then confirm your details. You can order as a guest or sign in for saved details and history.
        </p>
      </header>

      <form
        onSubmit={handleSubmit}
        className="mt-10 grid gap-8 lg:grid-cols-[1.5fr_1fr] lg:items-start"
      >
        <div className="space-y-6">
          <section className="card p-6 sm:p-8 rounded-3xl">
            <h2 className="font-display text-2xl text-espresso">Order type</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {orderTypes.map((type) => {
                const selected = orderType === type.value;
                return (
                  <button
                    key={type.value}
                    type="button"
                    onClick={() => setOrderType(type.value)}
                    className={`rounded-2xl border p-5 text-left transition-all duration-300 ease-expo ${
                      selected
                        ? "border-espresso bg-espresso text-cream shadow-md"
                        : "border-espresso/15 bg-white hover:border-espresso/35 hover:bg-espresso/[0.01]"
                    }`}
                  >
                    <p className="text-sm font-semibold">
                      {ORDER_TYPE_LABELS[type.value]}
                    </p>
                    <p
                      className={`mt-1.5 text-xs leading-relaxed ${
                        selected ? "text-cream/80" : "text-espresso/60"
                      }`}
                    >
                      {type.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="card p-6 sm:p-8 rounded-3xl">
            <h2 className="font-display text-2xl text-espresso">Payment</h2>
            <p className="mt-1.5 text-xs text-espresso/60">
              Choose how you would like to pay. Cash or mobile money is collected
              at the counter.
            </p>
            <div className="mt-5 grid gap-4 sm:grid-cols-3">
              {paymentMethods.map((method) => {
                const selected = paymentMethod === method;
                return (
                  <button
                    key={method}
                    type="button"
                    onClick={() => setPaymentMethod(method)}
                    className={`rounded-2xl border p-5 text-left transition-all duration-300 ease-expo ${
                      selected
                        ? "border-espresso bg-espresso text-cream shadow-md"
                        : "border-espresso/15 bg-white hover:border-espresso/35 hover:bg-espresso/[0.01]"
                    }`}
                  >
                    <p className="text-sm font-semibold">
                      {PAYMENT_METHOD_LABELS[method]}
                    </p>
                    <p
                      className={`mt-1.5 text-xs leading-relaxed ${
                        selected ? "text-cream/80" : "text-espresso/60"
                      }`}
                    >
                      {PAYMENT_METHOD_HINTS[method]}
                    </p>
                  </button>
                );
              })}
            </div>

            {paymentMethod !== "cash" && (
              <div className="mt-6">
                <label htmlFor="payment-reference" className="label font-medium text-espresso">
                  Transaction reference{" "}
                  <span className="text-espresso/45 font-normal">(optional)</span>
                </label>
                <input
                  id="payment-reference"
                  type="text"
                  value={paymentReference}
                  onChange={(event) => setPaymentReference(event.target.value)}
                  placeholder="e.g. 0912345678 or the SMS reference"
                  className="input mt-1.5"
                />
                <p className="mt-2 text-xs leading-relaxed text-espresso/60">
                  Pay with {PAYMENT_METHOD_LABELS[paymentMethod]} in your app,
                  then paste the reference so we can confirm it before handover.
                </p>
              </div>
            )}
          </section>

          <section className="card p-6 sm:p-8 rounded-3xl">
            <h2 className="font-display text-2xl text-espresso">Your details</h2>
            <p className="mt-1.5 text-xs text-espresso/60">
              {user
                ? "We use your account details and send live updates to your orders page."
                : "Checking out as a guest — no account needed. Keep the tracking link we show next so you can follow your order."}
            </p>
            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              {!user && (
                <>
                  <div>
                    <label htmlFor="guest-name" className="label font-medium text-espresso">
                      Full name
                    </label>
                    <input
                      id="guest-name"
                      type="text"
                      required
                      autoComplete="name"
                      value={guestName}
                      onChange={(event) => setGuestName(event.target.value)}
                      placeholder="Meron Bekele"
                      className="input mt-1.5"
                    />
                  </div>
                  <div>
                    <label htmlFor="guest-email" className="label font-medium text-espresso">
                      Email{" "}
                      <span className="text-espresso/45 font-normal">(optional)</span>
                    </label>
                    <input
                      id="guest-email"
                      type="email"
                      autoComplete="email"
                      value={guestEmail}
                      onChange={(event) => setGuestEmail(event.target.value)}
                      placeholder="you@example.com"
                      className="input mt-1.5"
                    />
                  </div>
                  <p className="text-xs leading-relaxed text-espresso/60 sm:col-span-2">
                    Want order history and saved details?{" "}
                    <Link
                      href="/login?next=/checkout"
                      className="font-semibold text-coffee hover:underline"
                    >
                      Log in
                    </Link>{" "}
                    or{" "}
                    <Link
                      href="/register"
                      className="font-semibold text-coffee hover:underline"
                    >
                      create an account
                    </Link>
                    . Your cart stays in this browser.
                  </p>
                </>
              )}

              {orderType === "dine_in" && (
                <div>
                  <label htmlFor="table" className="label font-medium text-espresso">
                    Table number
                  </label>
                  <input
                    id="table"
                    type="text"
                    required
                    value={tableNumber}
                    onChange={(event) => setTableNumber(event.target.value)}
                    placeholder="e.g. 12"
                    className="input mt-1.5"
                  />
                </div>
              )}

              <div>
                <label htmlFor="phone" className="label font-medium text-espresso">
                  Phone{" "}
                  <span className="text-espresso/45 font-normal">(optional)</span>
                </label>
                <input
                  id="phone"
                  type="tel"
                  autoComplete="tel"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  placeholder="+251 91 234 5678"
                  className="input mt-1.5"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="notes" className="label font-medium text-espresso">
                  Notes for the kitchen{" "}
                  <span className="text-espresso/45 font-normal">(optional)</span>
                </label>
                <textarea
                  id="notes"
                  rows={3}
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  placeholder="Allergies, no sugar, extra napkins…"
                  className="input mt-1.5 resize-none"
                />
              </div>
            </div>
          </section>

          {error && (
            <p className="rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-700">
              {error}
            </p>
          )}
        </div>

        <aside className="card p-8 rounded-3xl lg:sticky lg:top-28">
          <h2 className="font-display text-2xl text-espresso">Your order</h2>
          <ul className="mt-6 space-y-4">
            {items.map((item) => (
              <li
                key={item.id}
                className="flex items-start justify-between gap-4 text-sm"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium text-espresso">{item.name}</p>
                  <p className="mt-0.5 text-xs text-espresso/60">
                    {item.quantity} × {formatCurrency(item.price)}
                  </p>
                </div>
                <span className="whitespace-nowrap font-semibold text-espresso">
                  {formatCurrency(Number(item.price) * item.quantity)}
                </span>
              </li>
            ))}
          </ul>

          <dl className="mt-6 space-y-3 border-t border-espresso/10 pt-6 text-sm">
            <div className="flex justify-between">
              <dt className="text-espresso/60">Subtotal</dt>
              <dd className="font-semibold text-espresso">{formatCurrency(subtotal)}</dd>
            </div>
            <div className="flex items-center justify-between border-t border-espresso/10 pt-4">
              <dt className="font-semibold text-espresso">Total</dt>
              <dd className="font-display text-3xl text-espresso">{formatCurrency(total)}</dd>
            </div>
          </dl>

          <button
            type="submit"
            disabled={loading}
            className="btn btn-primary mt-8 w-full py-4 text-base shadow-lg hover:shadow-xl transition-all duration-300 ease-expo"
          >
            {loading ? "Placing order…" : "Place order"}
          </button>
          <p className="mt-4 text-center text-xs leading-relaxed text-espresso/50">
            {PAYMENT_METHOD_LABELS[paymentMethod]} — collected at the counter. No card needed now.
          </p>
        </aside>
      </form>
    </div>
  );
}
