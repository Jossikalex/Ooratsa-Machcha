"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";

interface FactorRow {
  id: string;
  status: string;
  friendly_name?: string | null;
  factor_type?: string;
}

export default function SecurityPage() {
  const supabase = useMemo(() => createClient(), []);
  const [factors, setFactors] = useState<FactorRow[]>([]);
  const [aal, setAal] = useState("aal1");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [enrollData, setEnrollData] = useState<{
    id: string;
    qr: string;
    secret: string;
  } | null>(null);
  const [code, setCode] = useState("");

  const load = useCallback(async () => {
    setLoading(true);

    const [factorResult, levelResult] = await Promise.all([
      supabase.auth.mfa.listFactors(),
      supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
    ]);

    if (factorResult.error) {
      setError(factorResult.error.message);
    } else {
      setFactors(
        ((factorResult.data?.totp ?? []) as FactorRow[]).filter(
          (factor) => factor.status === "verified"
        )
      );
    }

    if (levelResult.data?.currentLevel) {
      setAal(levelResult.data.currentLevel);
    }

    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    load();
  }, [load]);

  async function startEnroll() {
    setBusy(true);
    setError(null);
    setMessage(null);

    try {
      const { data: list } = await supabase.auth.mfa.listFactors();

      // Clean up abandoned enrollments so the new one can start.
      const stale = ((list?.totp ?? []) as FactorRow[]).filter(
        (factor) => factor.status !== "verified"
      );
      for (const factor of stale) {
        await supabase.auth.mfa.unenroll({ factorId: factor.id });
      }

      const { data, error: enrollError } = await supabase.auth.mfa.enroll({
        factorType: "totp",
        friendlyName: "Ella Kitchen Café",
      });

      if (enrollError) throw enrollError;
      if (!data?.totp) {
        throw new Error("Could not start authenticator setup.");
      }

      setEnrollData({
        id: data.id,
        qr: data.totp.qr_code,
        secret: data.totp.secret,
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not start authenticator setup."
      );
    } finally {
      setBusy(false);
    }
  }

  async function confirmEnroll(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!enrollData) return;

    if (code.trim().length < 6) {
      setError("Enter the 6-digit code from your authenticator app.");
      return;
    }

    setBusy(true);
    setError(null);

    try {
      const { data: challenge, error: challengeError } =
        await supabase.auth.mfa.challenge({ factorId: enrollData.id });

      if (challengeError || !challenge) {
        throw challengeError ?? new Error("Could not verify that code.");
      }

      const { error: verifyError } = await supabase.auth.mfa.verify({
        factorId: enrollData.id,
        challengeId: challenge.id,
        code: code.trim(),
      });

      if (verifyError) throw verifyError;

      setMessage("Two-factor authentication is now protecting your account.");
      setEnrollData(null);
      setCode("");
      await load();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not verify that code."
      );
    } finally {
      setBusy(false);
    }
  }

  async function removeFactor(factorId: string) {
    if (
      !window.confirm(
        "Turn off two-factor authentication? Your account will be easier to access if your password leaks."
      )
    ) {
      return;
    }

    setBusy(true);
    setError(null);
    setMessage(null);

    try {
      const { error: removeError } = await supabase.auth.mfa.unenroll({
        factorId,
      });
      if (removeError) throw removeError;
      setMessage("Two-factor authentication was turned off.");
      await load();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not remove that authenticator."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        href="/account"
        className="inline-flex items-center gap-2 text-sm font-medium text-espresso/55 transition hover:text-espresso"
      >
        ← Back to account
      </Link>

      <header className="mt-5 border-b border-espresso/10 pb-6">
        <p className="eyebrow">Account security</p>
        <h1 className="mt-2 font-display text-4xl tracking-tight">
          Two-factor authentication
        </h1>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-espresso/55">
          Add a second step to sign-in using an authenticator app such as Google
          Authenticator, Authy or 1Password. Recommended for every staff
          account, and required for administrators handling money or staff.
        </p>
      </header>

      {error && (
        <p className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </p>
      )}
      {message && (
        <p className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {message}
        </p>
      )}

      <section className="card mt-6 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl">Authenticator app</h2>
            <p className="mt-1 text-xs text-espresso/50">
              Session level:{" "}
              <span className="font-semibold uppercase tracking-wide">
                {aal}
              </span>
              {aal === "aal2" ? " — verified this session" : ""}
            </p>
          </div>
          {!loading && factors.length === 0 && !enrollData && (
            <button
              type="button"
              onClick={startEnroll}
              disabled={busy}
              className="btn btn-primary btn-sm"
            >
              {busy ? "Starting…" : "Set up authenticator"}
            </button>
          )}
        </div>

        {loading ? (
          <div className="mt-4 h-16 animate-pulse rounded-xl bg-espresso/5" />
        ) : factors.length > 0 ? (
          <ul className="mt-4 space-y-3">
            {factors.map((factor) => (
              <li
                key={factor.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-espresso/10 bg-white/60 px-4 py-3"
              >
                <div>
                  <p className="text-sm font-semibold">
                    {factor.friendly_name || "Authenticator app"}
                  </p>
                  <p className="text-xs text-emerald-700">
                    Active · 6-digit codes
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => removeFactor(factor.id)}
                  className="btn btn-danger btn-sm"
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        ) : (
          !enrollData && (
            <p className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
              Two-factor authentication is off. Turn it on to protect your
              account even if your password is stolen.
            </p>
          )
        )}

        {enrollData && (
          <form onSubmit={confirmEnroll} className="mt-5 border-t border-espresso/10 pt-5">
            <p className="text-sm font-semibold">1. Scan this QR code</p>
            <div className="mt-3 flex flex-wrap items-start gap-5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={enrollData.qr}
                alt="QR code for authenticator setup"
                className="h-40 w-40 rounded-xl border border-espresso/10 bg-white p-2"
              />
              <div className="min-w-0 flex-1">
                <p className="text-xs leading-relaxed text-espresso/55">
                  Cannot scan? Enter this setup key in your authenticator app:
                </p>
                <code className="mt-2 block break-all rounded-lg bg-espresso/5 px-3 py-2 text-xs">
                  {enrollData.secret}
                </code>
              </div>
            </div>

            <p className="mt-5 text-sm font-semibold">2. Enter the 6-digit code</p>
            <div className="mt-2 flex flex-wrap items-end gap-3">
              <div className="w-40">
                <label htmlFor="enroll-code" className="label">
                  Code
                </label>
                <input
                  id="enroll-code"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={code}
                  onChange={(event) =>
                    setCode(event.target.value.replace(/\D/g, ""))
                  }
                  placeholder="123456"
                  className="input text-center tracking-[0.3em]"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="btn btn-primary"
              >
                {busy ? "Verifying…" : "Turn on 2FA"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setEnrollData(null);
                  setCode("");
                }}
                className="btn btn-ghost"
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </section>

      <p className="mt-4 text-xs leading-relaxed text-espresso/40">
        Lost your authenticator? An administrator can remove the factor from
        Supabase → Authentication → Users. Keep a backup code with your
        authenticator app.
      </p>
    </div>
  );
}
