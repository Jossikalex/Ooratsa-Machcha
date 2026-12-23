"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Complaint, ComplaintStatus } from "@/lib/types";
import {
  COMPLAINT_STATUS_LABELS,
  formatDateTime,
  orderCode,
} from "@/lib/utils";

const STATUS_FILTERS: Array<{ value: "all" | ComplaintStatus; label: string }> = [
  { value: "all", label: "All" },
  { value: "open", label: "Open" },
  { value: "in_progress", label: "In progress" },
  { value: "resolved", label: "Resolved" },
];

const statusStyles: Record<ComplaintStatus, string> = {
  open: "bg-amber-100 text-amber-800",
  in_progress: "bg-sky-100 text-sky-800",
  resolved: "bg-emerald-100 text-emerald-800",
};

const STATUS_OPTIONS: ComplaintStatus[] = ["open", "in_progress", "resolved"];

export default function ManagerComplaintsPage() {
  const supabase = useMemo(() => createClient(), []);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [filter, setFilter] = useState<"all" | ComplaintStatus>("all");
  const [responses, setResponses] = useState<Record<string, string>>({});
  const [statuses, setStatuses] = useState<Record<string, ComplaintStatus>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);

    const { data, error: queryError } = await supabase
      .from("complaints")
      .select("*, profiles(full_name, email)")
      .order("created_at", { ascending: false });

    if (queryError) {
      setError(queryError.message);
      setLoading(false);
      return;
    }

    const rows = (data ?? []) as Complaint[];
    setComplaints(rows);
    setResponses(
      Object.fromEntries(rows.map((row) => [row.id, row.response ?? ""]))
    );
    setStatuses(
      Object.fromEntries(rows.map((row) => [row.id, row.status])) as Record<
        string,
        ComplaintStatus
      >
    );
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    load();
  }, [load]);

  async function saveComplaint(complaint: Complaint) {
    setSavingId(complaint.id);
    setError(null);
    setSavedId(null);

    try {
      const { data, error: updateError } = await supabase
        .from("complaints")
        .update({
          response: responses[complaint.id]?.trim() || null,
          status: statuses[complaint.id] ?? complaint.status,
        })
        .eq("id", complaint.id)
        .select("*, profiles(full_name, email)")
        .single();

      if (updateError) throw updateError;

      const updated = data as Complaint;
      setComplaints((prev) =>
        prev.map((item) => (item.id === complaint.id ? updated : item))
      );
      setResponses((prev) => ({
        ...prev,
        [complaint.id]: updated.response ?? "",
      }));
      setStatuses((prev) => ({
        ...prev,
        [complaint.id]: updated.status,
      }));
      setSavedId(complaint.id);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not save this response."
      );
    } finally {
      setSavingId(null);
    }
  }

  const filtered =
    filter === "all"
      ? complaints
      : complaints.filter((complaint) => complaint.status === filter);

  return (
    <div>
      <header className="flex flex-col gap-3 border-b border-espresso/10 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">Customer care</p>
          <h1 className="mt-2 font-display text-4xl tracking-tight">
            Complaints
          </h1>
          <p className="mt-2 max-w-xl text-sm text-espresso/55">
            Read what customers reported, reply once and keep the status up to
            date. Their orders page updates instantly.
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

      <div className="no-scrollbar mt-6 flex gap-2 overflow-x-auto pb-1">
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

      {loading ? (
        <div className="mt-4 space-y-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="card h-52 animate-pulse bg-white/60" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="card mt-4 px-6 py-14 text-center">
          <p className="font-display text-2xl">All clear</p>
          <p className="mt-2 text-sm text-espresso/50">
            No complaints match this filter.
          </p>
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          {filtered.map((complaint) => {
            const profile = complaint.profiles;
            const customerName = profile?.full_name || "Customer";
            const customerEmail = profile?.email;

            return (
              <article key={complaint.id} className="card p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-xl">
                      {complaint.subject}
                    </h2>
                    <p className="mt-1 text-xs text-espresso/45">
                      {customerName}
                      {customerEmail ? ` · ${customerEmail}` : ""} ·{" "}
                      {formatDateTime(complaint.created_at)}
                      {complaint.order_id
                        ? ` · Order ${orderCode(complaint.order_id)}`
                        : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`badge ${statusStyles[complaint.status]}`}
                    >
                      {COMPLAINT_STATUS_LABELS[complaint.status]}
                    </span>
                  </div>
                </div>

                <p className="mt-4 whitespace-pre-line rounded-xl bg-cream px-4 py-3 text-sm leading-relaxed text-espresso/70">
                  {complaint.message}
                </p>

                <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_11rem] sm:items-end">
                  <div>
                    <label
                      htmlFor={`response-${complaint.id}`}
                      className="label"
                    >
                      Response to the customer
                    </label>
                    <textarea
                      id={`response-${complaint.id}`}
                      rows={3}
                      value={responses[complaint.id] ?? ""}
                      onChange={(event) =>
                        setResponses((prev) => ({
                          ...prev,
                          [complaint.id]: event.target.value,
                        }))
                      }
                      placeholder="Apologise, explain and offer a resolution…"
                      className="input resize-none"
                    />
                  </div>

                  <div className="space-y-2">
                    <div>
                      <label
                        htmlFor={`status-${complaint.id}`}
                        className="label"
                      >
                        Status
                      </label>
                      <select
                        id={`status-${complaint.id}`}
                        value={statuses[complaint.id] ?? complaint.status}
                        onChange={(event) =>
                          setStatuses((prev) => ({
                            ...prev,
                            [complaint.id]: event.target.value as ComplaintStatus,
                          }))
                        }
                        className="input py-2 text-xs"
                      >
                        {STATUS_OPTIONS.map((status) => (
                          <option key={status} value={status}>
                            {COMPLAINT_STATUS_LABELS[status]}
                          </option>
                        ))}
                      </select>
                    </div>
                    <button
                      type="button"
                      onClick={() => saveComplaint(complaint)}
                      disabled={savingId === complaint.id}
                      className="btn btn-primary btn-sm w-full"
                    >
                      {savingId === complaint.id
                        ? "Saving…"
                        : savedId === complaint.id
                          ? "Saved ✓"
                          : "Save reply"}
                    </button>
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
