"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function ForgotPasswordPage() {
  const supabase = useMemo(() => createClient(), []);
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        {
          redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
        }
      );

      if (resetError) throw resetError;
      setSent(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not send the reset email. Try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-md px-4 py-16 sm:px-6">
      <p className="eyebrow">Account recovery</p>
      <h1 className="mt-2 font-display text-4xl tracking-tight">
        Forgot password
      </h1>
      <p className="mt-2 text-sm text-espresso/55">
        Enter the email you signed up with and we will send you a secure reset
        link.
      </p>

      {sent ? (
        <div className="card mt-8 p-5">
          <p className="font-display text-2xl">Check your inbox</p>
          <p className="mt-2 text-sm leading-relaxed text-espresso/60">
            If an account exists for <strong>{email.trim()}</strong>, a reset
            link is on its way. It opens a page where you can choose a new
            password.
          </p>
          <Link href="/login" className="btn btn-outline mt-5 w-full">
            Back to log in
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-8 space-y-4">
          <div>
            <label htmlFor="email" className="label">
              Email
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              className="input"
            />
          </div>

          {error && (
            <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn btn-primary w-full py-3"
          >
            {loading ? "Sending…" : "Send reset link"}
          </button>
        </form>
      )}

      <p className="mt-5 text-sm text-espresso/55">
        Remembered it?{" "}
        <Link
          href="/login"
          className="font-semibold text-coffee underline-offset-4 hover:underline"
        >
          Log in
        </Link>
      </p>
    </div>
  );
}
