"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { roleHome } from "@/lib/roles";
import type { Role } from "@/lib/types";

interface AuthFormProps {
  staffOnly?: boolean;
  title?: string;
  subtitle?: string;
  showRegisterLink?: boolean;
}

export function AuthForm({
  staffOnly = false,
  title = "Log in",
  subtitle = "Sign in to order, track deliveries and manage your account.",
  showRegisterLink = true,
}: AuthFormProps) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [stage, setStage] = useState<"credentials" | "mfa">("credentials");
  const [factorId, setFactorId] = useState<string | null>(null);
  const [challengeId, setChallengeId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function finishSignIn() {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setError("Your session expired. Please sign in again.");
      setStage("credentials");
      return;
    }

    let role: Role | null = null;
    const { data } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    role = (data?.role as Role | undefined) ?? null;

    if (staffOnly && (!role || role === "customer")) {
      await supabase.auth.signOut();
      setStage("credentials");
      setPassword("");
      setError(
        "This portal is for café staff. Customers can sign in on the main login page."
      );
      return;
    }

    if (staffOnly) {
      router.push(roleHome(role));
      router.refresh();
      return;
    }

    const next = new URLSearchParams(window.location.search).get("next");
    const destination =
      next && next.startsWith("/") ? next : roleHome(role ?? "customer");

    router.push(destination);
    router.refresh();
  }

  async function handleCredentials(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (signInError) {
        setError(signInError.message);
        return;
      }

      const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();

      if (aal && aal.nextLevel === "aal2" && aal.currentLevel !== "aal2") {
        const { data: factors, error: factorError } =
          await supabase.auth.mfa.listFactors();
        const factor =
          factors?.totp.find((item) => item.status === "verified") ??
          factors?.totp[0];

        if (factorError || !factor) {
          setError(
            "Two-factor authentication is required but no authenticator is set up. Ask an administrator for help."
          );
          await supabase.auth.signOut();
          return;
        }

        const { data: challenge, error: challengeError } =
          await supabase.auth.mfa.challenge({ factorId: factor.id });

        if (challengeError || !challenge) {
          setError(
            challengeError?.message ??
              "Could not start two-factor verification."
          );
          return;
        }

        setFactorId(factor.id);
        setChallengeId(challenge.id);
        setStage("mfa");
        return;
      }

      await finishSignIn();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleMfa(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!factorId || !challengeId) {
      setError("Two-factor session expired. Please sign in again.");
      setStage("credentials");
      return;
    }

    if (code.trim().length < 6) {
      setError("Enter the 6-digit code from your authenticator app.");
      return;
    }

    setLoading(true);

    try {
      const { error: verifyError } = await supabase.auth.mfa.verify({
        factorId,
        challengeId,
        code: code.trim(),
      });

      if (verifyError) {
        setError(verifyError.message);
        return;
      }

      await finishSignIn();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not verify that code."
      );
    } finally {
      setLoading(false);
    }
  }

  async function cancelMfa() {
    await supabase.auth.signOut();
    setStage("credentials");
    setCode("");
    setFactorId(null);
    setChallengeId(null);
    setError(null);
  }

  return (
    <div className="mx-auto w-full max-w-md">
      <p className="eyebrow">{staffOnly ? "Staff portal" : "Welcome back"}</p>
      <h1 className="mt-2 font-display text-4xl tracking-tight">{title}</h1>
      <p className="mt-2 text-sm text-espresso/55">{subtitle}</p>

      {stage === "credentials" ? (
        <form onSubmit={handleCredentials} className="mt-8 space-y-4">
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

          <div>
            <label htmlFor="password" className="label">
              Password
            </label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="••••••••"
              className="input"
            />
            <div className="mt-2 text-right">
              <Link
                href="/forgot-password"
                className="text-xs font-medium text-espresso/45 underline-offset-4 hover:text-espresso hover:underline"
              >
                Forgot password?
              </Link>
            </div>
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
            {loading ? "Signing in…" : "Sign in"}
          </button>
        </form>
      ) : (
        <form onSubmit={handleMfa} className="mt-8 space-y-4">
          <div className="rounded-xl border border-espresso/10 bg-white/70 px-4 py-3 text-sm text-espresso/65">
            Open your authenticator app and enter the 6-digit code for{" "}
            <span className="font-semibold">Ella Kitchen Café</span>.
          </div>

          <div>
            <label htmlFor="mfa-code" className="label">
              Authentication code
            </label>
            <input
              id="mfa-code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              required
              value={code}
              onChange={(event) =>
                setCode(event.target.value.replace(/\D/g, ""))
              }
              placeholder="123456"
              className="input text-center text-lg tracking-[0.4em]"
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
            {loading ? "Verifying…" : "Verify and continue"}
          </button>
          <button
            type="button"
            onClick={cancelMfa}
            className="btn btn-ghost w-full"
          >
            Use a different account
          </button>
        </form>
      )}

      {showRegisterLink && (
        <p className="mt-5 text-sm text-espresso/55">
          New to Ella Kitchen Café?{" "}
          <Link
            href="/register"
            className="font-semibold text-coffee underline-offset-4 hover:underline"
          >
            Create an account
          </Link>
        </p>
      )}

      <p className="mt-8 rounded-xl border border-espresso/10 bg-white/60 px-4 py-3 text-xs leading-relaxed text-espresso/50">
        {staffOnly ? (
          <>
            <span className="font-semibold text-espresso/65">
              For managers and admins.
            </span>{" "}
            Staff accounts are created by an administrator. If you can sign in
            but cannot see your dashboard, ask an admin to set your role.
          </>
        ) : (
          <>
            <span className="font-semibold text-espresso/65">
              Looking for the staff portal?
            </span>{" "}
            Managers and admins sign in at{" "}
            <Link
              href="/staff"
              className="font-semibold text-coffee hover:underline"
            >
              /staff
            </Link>
            .
          </>
        )}
      </p>
    </div>
  );
}
