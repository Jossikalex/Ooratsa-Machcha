"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Profile } from "@/lib/types";
import { ROLE_LABELS } from "@/lib/roles";
import { formatDate } from "@/lib/utils";

export default function AccountPage() {
  const supabase = useMemo(() => createClient(), []);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    (async () => {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!active) return;
        if (!user) {
          setLoading(false);
          return;
        }

        const { data } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", user.id)
          .maybeSingle();

        if (!active) return;

        const row = (data as Profile | null) ?? null;
        setProfile(row);
        setFullName(row?.full_name ?? "");
        setPhone(row?.phone ?? "");
        setLoading(false);
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : "Could not load your profile."
        );
        setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [supabase]);

  async function handleProfileSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!profile) return;

    setSaving(true);
    setError(null);
    setSaved(false);

    try {
      const { error: updateError } = await supabase
        .from("profiles")
        .update({
          full_name: fullName.trim(),
          phone: phone.trim() || null,
        })
        .eq("id", profile.id);

      if (updateError) throw updateError;

      setProfile({
        ...profile,
        full_name: fullName.trim(),
        phone: phone.trim() || null,
      });
      setSaved(true);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not save your profile."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handlePasswordSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    setPasswordMessage(null);

    if (newPassword.length < 6) {
      setPasswordMessage("Use at least 6 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordMessage("The two passwords do not match.");
      return;
    }

    setPasswordSaving(true);

    try {
      const { error: updateError } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (updateError) throw updateError;

      setNewPassword("");
      setConfirmPassword("");
      setPasswordMessage("Password updated.");
    } catch (err) {
      setPasswordMessage(
        err instanceof Error ? err.message : "Could not update your password."
      );
    } finally {
      setPasswordSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="card h-64 animate-pulse border-none bg-white/50" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="mx-auto flex min-h-[60vh] w-full max-w-3xl flex-col items-center justify-center px-4 text-center sm:px-6">
        <div className="animate-fade-up">
          <p className="eyebrow">Account</p>
          <h1 className="mt-4 font-display text-4xl sm:text-5xl">Please sign in</h1>
          <p className="mx-auto mt-4 max-w-sm text-base text-espresso/60">
            Log in to manage your profile, track orders, and unlock exclusive rewards.
          </p>
          <Link href="/login" className="btn btn-primary mt-8 px-10">
            Log in to your account
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <header className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="animate-fade-up">
          <p className="eyebrow">Your account</p>
          <h1 className="mt-3 font-display text-4xl tracking-tight sm:text-5xl">
            {profile.full_name || "Your profile"}
          </h1>
          <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-espresso/60">
            <span>{profile.email}</span>
            <span className="h-1 w-1 rounded-full bg-espresso/20" />
            <span className="font-medium text-caramel">{ROLE_LABELS[profile.role]}</span>
            <span className="h-1 w-1 rounded-full bg-espresso/20" />
            <span>Joined {formatDate(profile.created_at)}</span>
          </div>
        </div>
        <Link href="/orders" className="btn btn-outline animate-fade-up w-full sm:w-auto">
          View my orders
        </Link>
      </header>

      {error && (
        <div className="mt-8 animate-scale-up rounded-2xl border border-rose-100 bg-rose-50/50 p-4 text-sm text-rose-600 backdrop-blur-sm">
          <p className="flex items-center gap-2">
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            {error}
          </p>
        </div>
      )}

      <div className="mt-12 grid gap-8">
        <form
          onSubmit={handleProfileSubmit}
          className="card overflow-hidden border-none p-6 sm:p-8 animate-fade-up"
          style={{ animationDelay: "100ms" }}
        >
          <div className="mb-8">
            <h2 className="font-display text-2xl text-espresso">Profile details</h2>
            <p className="mt-2 text-sm text-espresso/50">
              Update your personal information to help us provide a better service.
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="fullName" className="label">
                Full name
              </label>
              <input
                id="fullName"
                type="text"
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                placeholder="Your name"
                className="input"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="phone" className="label">
                Phone number
              </label>
              <input
                id="phone"
                type="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="+251 91 234 5678"
                className="input"
              />
            </div>
            <div className="sm:col-span-2 space-y-1.5">
              <label htmlFor="email" className="label">
                Email address
              </label>
              <input
                id="email"
                type="email"
                value={profile.email ?? ""}
                disabled
                className="input cursor-not-allowed bg-espresso/[0.02] opacity-60"
              />
            </div>
          </div>

          <div className="mt-8 flex items-center gap-4">
            <button type="submit" disabled={saving} className="btn btn-primary min-w-[140px]">
              {saving ? "Saving changes..." : "Save changes"}
            </button>
            {saved && (
              <span className="animate-scale-up text-sm font-medium text-sage flex items-center gap-1.5">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                Changes saved
              </span>
            )}
          </div>
        </form>

        <form
          onSubmit={handlePasswordSubmit}
          className="card overflow-hidden border-none p-6 sm:p-8 animate-fade-up"
          style={{ animationDelay: "200ms" }}
        >
          <div className="mb-8">
            <h2 className="font-display text-2xl text-espresso">Security & Password</h2>
            <p className="mt-2 text-sm text-espresso/50">
              Keep your account secure by using a strong, unique password.
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="newPassword" className="label">
                New password
              </label>
              <input
                id="newPassword"
                type="password"
                autoComplete="new-password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                placeholder="At least 6 characters"
                className="input"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="confirmPassword" className="label">
                Confirm password
              </label>
              <input
                id="confirmPassword"
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                placeholder="Repeat new password"
                className="input"
              />
            </div>
          </div>

          <div className="mt-8 flex items-center gap-4">
            <button
              type="submit"
              disabled={passwordSaving}
              className="btn btn-outline min-w-[160px]"
            >
              {passwordSaving ? "Updating..." : "Update password"}
            </button>
            {passwordMessage && (
              <span className="animate-scale-up text-sm font-medium text-espresso/60">
                {passwordMessage}
              </span>
            )}
          </div>
        </form>

        <section
          className="card flex flex-wrap items-center justify-between gap-6 overflow-hidden border-none p-6 sm:p-8 animate-fade-up"
          style={{ animationDelay: "300ms" }}
        >
          <div>
            <h2 className="font-display text-2xl text-espresso">Two-Factor Authentication</h2>
            <p className="mt-2 text-sm text-espresso/50">
              Add an extra layer of security with an authenticator app.
            </p>
          </div>
          <Link href="/account/security" className="btn btn-outline w-full sm:w-auto">
            Manage 2FA settings
          </Link>
        </section>
      </div>
    </div>
  );
}
