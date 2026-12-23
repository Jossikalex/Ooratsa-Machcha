import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import type { OrderStatus, PaymentMethod } from "@/lib/types";
import { ORDER_STATUS_LABELS, PAYMENT_METHOD_LABELS, formatCurrency } from "@/lib/utils";

interface NotifyPayload {
  orderId?: string;
}

interface OrderRow {
  id: string;
  user_id: string | null;
  guest_name: string | null;
  guest_email: string | null;
  phone: string | null;
  status: OrderStatus;

  order_type: string;
  total: number;
  address: string | null;
  payment_method: PaymentMethod;
}

function messageFor(order: OrderRow): { subject: string; body: string } {
  const label =
    order.status === "completed"
        ? "Your order has arrived"
        : order.status === "cancelled"
          ? "Your order was cancelled"
          : `Order update: ${ORDER_STATUS_LABELS[order.status]}`;

  const lines = [
    `Hi ${order.guest_name || "there"},`,
    "",
    `${label}.`,
    "",
    `Order total: ${formatCurrency(order.total)}`,
    `Payment: ${PAYMENT_METHOD_LABELS[order.payment_method]}`,
  ];

  lines.push(
    "",
    "You can follow the live status from your order page.",
    "",
    "— Ella Kitchen Café"
  );

  return { subject: label, body: lines.join("\n") };
}

export async function POST(request: Request) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }

  let payload: NotifyPayload;
  try {
    payload = (await request.json()) as NotifyPayload;
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const orderId = payload.orderId;
  if (!orderId) {
    return NextResponse.json({ error: "Missing orderId." }, { status: 400 });
  }

  const { data: orderData, error: orderError } = await supabase
    .from("orders")
    .select(
      "id, user_id, guest_name, guest_email, phone, status, order_type, total, payment_method"
    )
    .eq("id", orderId)
    .maybeSingle();

  if (orderError || !orderData) {
    return NextResponse.json(
      { error: orderError?.message ?? "Order not found." },
      { status: 404 }
    );
  }

  const order = orderData as OrderRow;

  // Resolve the customer without granting staff broad profile access. The RPC
  // is staff-only.
  const { data: contactData } = await supabase.rpc("get_order_contact", {
    p_order_id: order.id,
  });
  const contact = Array.isArray(contactData) ? contactData[0] : contactData;

  let recipient = contact?.email ?? order.guest_email;
  let recipientName = contact?.full_name ?? order.guest_name;

  const { subject, body } = messageFor({
    ...order,
    guest_name: recipientName ?? order.guest_name,
  });

  const { data: queued, error: queueError } = await supabase
    .from("notifications")
    .insert({
      order_id: order.id,
      channel: "email",
      recipient,
      subject,
      body,
      status: "queued",
    })
    .select("id")
    .single();

  if (queueError) {
    return NextResponse.json({ error: queueError.message }, { status: 400 });
  }

  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;

  if (!apiKey || !from || !recipient) {
    return NextResponse.json({
      ok: true,
      queued: true,
      sent: false,
      reason: !recipient
        ? "No email on file — notification stored for staff follow-up."
        : "Email provider not configured (RESEND_API_KEY / EMAIL_FROM).",
    });
  }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: recipient,
        subject,
        text: body,
      }),
    });

    if (!response.ok) {
      const detail = await response.text();
      await supabase
        .from("notifications")
        .update({ status: "failed", error: detail.slice(0, 500) })
        .eq("id", queued?.id ?? "");

      return NextResponse.json(
        { ok: false, queued: true, sent: false, error: detail.slice(0, 200) },
        { status: 502 }
      );
    }

    await supabase
      .from("notifications")
      .update({ status: "sent", sent_at: new Date().toISOString(), error: null })
      .eq("id", queued?.id ?? "");

    return NextResponse.json({ ok: true, queued: true, sent: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Send failed";
    await supabase
      .from("notifications")
      .update({ status: "failed", error: message.slice(0, 500) })
      .eq("id", queued?.id ?? "");

    return NextResponse.json(
      { ok: false, queued: true, sent: false, error: message },
      { status: 502 }
    );
  }
}
