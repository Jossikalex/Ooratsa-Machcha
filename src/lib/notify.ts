"use client";

/**
 * Ask the server to queue (and, when configured, send) a status email for an
 * order. Fire-and-forget: a notification failure must never block service.
 */
export async function notifyOrder(orderId: string): Promise<void> {
  try {
    await fetch("/api/orders/notify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId }),
    });
  } catch {
    // Notifications are best-effort.
  }
}
