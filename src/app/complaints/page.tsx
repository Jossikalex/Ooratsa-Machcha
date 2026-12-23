"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Complaint, ComplaintStatus, Order } from "@/lib/types";
import {
  COMPLAINT_STATUS_LABELS,
  formatCurrency,
  formatDateTime,
  orderCode,
} from "@/lib/utils";

const statusStyles: Record<ComplaintStatus, string> = {
  open: "bg-amber-100 text-amber-800",
  in_progress: "bg-sky-100 text-sky-800",
  resolved: "bg-emerald-100 text-emerald-800",
};

export default function ComplaintsPage() {
  const supabase = useMemo(() => createClient(), []);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [subject, setSubject] = useState("");
  const [orderId, setOrderId] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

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

        const [complaintResult, orderResult] = await Promise.all([
          supabase
            .from("complaints")
            .select("*")
            .eq("user_id", user.id)
            .order("created_at", { ascending: false }),
          supabase
            .from("orders")
            .select("*")
            .eq("user_id", user.id)
            .order("created_at", { ascending: false }),
        ]);

        if (!active) return;
        if (complaintResult.error) throw complaintResult.error;
        if (orderResult.error) throw orderResult.error;

        setComplaints((complaintResult.data ?? []) as Complaint[]);
        setOrders((orderResult.data ?? []) as Order[]);
        setLoading(false);

        channel = supabase
          .channel(`customer-complaints-${user.id}`)
          .on(
            "postgres_changes",
            {
              event: "UPDATE",
              schema: "public",
              table: "complaints",
              filter: `user_id=eq.${user.id}`,
            },
            (payload) => {
              const updated = payload.new as Complaint;
              setComplaints((prev) =>
                prev.map((complaint) =>
                  complaint.id === updated.id
                    ? { ...complaint, ...updated }
                    : complaint
                )
              );
            }
          )
          .subscribe();
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : "Could not load your complaints."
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

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    if (!subject.trim() || !message.trim()) {
      setError("Please add a subject and a message.");
      return;
    }

    setSubmitting(true);

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setError("Please log in again to send a complaint.");
        return;
      }

      const { data, error: insertError } = await supabase
        .from("complaints")
        .insert({
          user_id: user.id,
          order_id: orderId || null,
          subject: subject.trim(),
          message: message.trim(),
          status: "open",
        })
        .select("*")
        .single();

      if (insertError) throw insertError;

      setComplaints((prev) => [data as Complaint, ...prev]);
      setSubject("");
      setOrderId("");
      setMessage("");
      setSuccess("Thank you — our team will look into this shortly.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not send your complaint. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <header className="border-b border-espresso/10 pb-6">
        <p className="eyebrow">We are listening</p>
        <h1 className="mt-2 font-display text-4xl tracking-tight">
          Complaints & feedback
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-espresso/55">
          Something not right? Tell us what happened and a manager will respond.
          You can track the status of every report here.
        </p>
      </header>

      <div className="mt-8 grid gap-6 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
        <form onSubmit={handleSubmit} className="card p-5 lg:sticky lg:top-24">
          <h2 className="font-display text-2xl">New complaint</h2>

          <div className="mt-4 space-y-4">
            <div>
              <label htmlFor="subject" className="label">
                Subject
              </label>
              <input
                id="subject"
                type="text"
                required
                value={subject}
                onChange={(event) => setSubject(event.target.value)}
                placeholder="A short summary"
                className="input"
              />
            </div>

            <div>
              <label htmlFor="order" className="label">
                Related order <span className="text-espresso/35">(optional)</span>
              </label>
              <select
                id="order"
                value={orderId}
                onChange={(event) => setOrderId(event.target.value)}
                className="input"
              >
                <option value="">Not about a specific order</option>
                {orders.map((order) => (
                  <option key={order.id} value={order.id}>
                    {orderCode(order.id)} · {formatDateTime(order.created_at)} ·{" "}
                    {formatCurrency(order.total)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="message" className="label">
                What happened?
              </label>
              <textarea
                id="message"
                required
                rows={5}
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                placeholder="Give us as much detail as you can…"
                className="input resize-none"
              />
            </div>
          </div>

          {error && (
            <p className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </p>
          )}

          {success && (
            <p className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
              {success}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="btn btn-primary mt-5 w-full py-3"
          >
            {submitting ? "Sending…" : "Send complaint"}
          </button>
        </form>

        <section>
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl">Your reports</h2>
            <span className="text-xs text-espresso/45">
              {complaints.length} total
            </span>
          </div>

          {loading ? (
            <div className="mt-4 space-y-3">
              {Array.from({ length: 2 }).map((_, index) => (
                <div
                  key={index}
                  className="card h-32 animate-pulse bg-white/60"
                />
              ))}
            </div>
          ) : complaints.length === 0 ? (
            <div className="card mt-4 px-5 py-12 text-center">
              <p className="font-display text-xl">No complaints yet</p>
              <p className="mt-2 text-sm text-espresso/50">
                We hope it stays that way. If not, this is the place.
              </p>
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {complaints.map((complaint) => (
                <article key={complaint.id} className="card p-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <h3 className="font-display text-lg leading-tight">
                      {complaint.subject}
                    </h3>
                    <span
                      className={`badge ${statusStyles[complaint.status]}`}
                    >
                      {COMPLAINT_STATUS_LABELS[complaint.status]}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-espresso/40">
                    {formatDateTime(complaint.created_at)}
                    {complaint.order_id
                      ? ` · Order ${orderCode(complaint.order_id)}`
                      : ""}
                  </p>
                  <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-espresso/65">
                    {complaint.message}
                  </p>

                  {complaint.response ? (
                    <div className="mt-4 rounded-xl border border-sage/30 bg-sage/10 px-4 py-3">
                      <p className="text-xs font-semibold uppercase tracking-wide text-sage">
                        Response from Ella Kitchen Café
                      </p>
                      <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-espresso/75">
                        {complaint.response}
                      </p>
                    </div>
                  ) : (
                    <p className="mt-3 text-xs italic text-espresso/40">
                      Awaiting a response from our team.
                    </p>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
