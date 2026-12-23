"use client";

import { type FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Profile, Role } from "@/lib/types";
import { ROLES, ROLE_LABELS, STAFF_ROLES } from "@/lib/roles";
import { formatDate } from "@/lib/utils";

const roleStyles: Record<Role, string> = {
  customer: "bg-espresso/5 text-espresso/60",
  admin: "bg-espresso text-cream",
  manager: "bg-caramel/15 text-coffee",
};

export default function AdminUsersPage() {
  const supabase = useMemo(() => createClient(), []);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<Role | "all">("all");
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [fullName, setFullName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [tempPassword, setTempPassword] = useState("");
  const [newRole, setNewRole] = useState<Role>("manager");
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [createMessage, setCreateMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error: queryError } = await supabase
      .from("profiles")
      .select("*")
      .order("created_at", { ascending: false });

    if (queryError) setError(queryError.message);
    else setProfiles((data ?? []) as Profile[]);

    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    load();
  }, [load]);

  async function updateRole(profile: Profile, role: Role) {
    if (role === profile.role) return;

    setUpdatingId(profile.id);
    setError(null);

    try {
      const { error: updateError } = await supabase
        .from("profiles")
        .update({ role })
        .eq("id", profile.id);

      if (updateError) throw updateError;

      setProfiles((prev) =>
        prev.map((item) =>
          item.id === profile.id ? { ...item, role } : item
        )
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not update this role."
      );
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleCreateStaff(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCreating(true);
    setCreateError(null);
    setCreateMessage(null);

    try {
      const response = await fetch("/api/admin/staff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName,
          email: newEmail,
          password: tempPassword,
          phone: newPhone,
          role: newRole,
        }),
      });

      const result = (await response.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };

      if (!response.ok) {
        throw new Error(result.error ?? "Could not create the staff account.");
      }

      setCreateMessage(result.message ?? "Staff account ready.");
      setFullName("");
      setNewEmail("");
      setNewPhone("");
      setTempPassword("");
      setNewRole("manager");
      setFormOpen(false);
      await load();
    } catch (err) {
      setCreateError(
        err instanceof Error ? err.message : "Could not create the staff account."
      );
    } finally {
      setCreating(false);
    }
  }

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return profiles.filter((profile) => {
      if (roleFilter !== "all" && profile.role !== roleFilter) return false;
      if (!term) return true;
      return (
        profile.full_name.toLowerCase().includes(term) ||
        (profile.email ?? "").toLowerCase().includes(term)
      );
    });
  }, [profiles, search, roleFilter]);

  const roleCounts = useMemo(() => {
    const counts: Record<Role, number> = {
      customer: 0,
      admin: 0,
      manager: 0,
    };
    for (const profile of profiles) counts[profile.role] += 1;
    return counts;
  }, [profiles]);

  return (
    <div>
      <header className="flex flex-col gap-3 border-b border-espresso/10 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">People</p>
          <h1 className="mt-2 font-display text-4xl tracking-tight">Users</h1>
          <p className="mt-2 max-w-xl text-sm text-espresso/55">
            Assign roles to give staff access to their workspace. Customers stay
            on the menu and ordering screens.
          </p>
        </div>
        <span className="badge bg-white text-espresso/60">
          {profiles.length} accounts
        </span>
      </header>

      <section className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {ROLES.map((role) => (
          <button
            key={role}
            type="button"
            onClick={() => setRoleFilter(roleFilter === role ? "all" : role)}
            className={`rounded-2xl border px-4 py-3 text-left transition ${
              roleFilter === role
                ? "border-espresso bg-espresso text-cream"
                : "border-espresso/10 bg-white/70 text-espresso hover:border-espresso/30"
            }`}
          >
            <span className="block text-[11px] font-semibold uppercase tracking-[0.16em] opacity-60">
              {ROLE_LABELS[role]}
            </span>
            <span className="mt-1 block font-display text-2xl leading-none">
              {roleCounts[role]}
            </span>
          </button>
        ))}
      </section>

      <section className="mt-5 rounded-2xl border border-espresso/10 bg-white/60 p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="font-display text-lg">Adding a staff member</p>
            <p className="mt-1 max-w-2xl text-xs leading-relaxed text-espresso/55">
              Create the account here with a temporary password, or ask them to
              register themselves and set their role in the list below. Staff can
              change the password later from Account.
            </p>
            <p className="mt-2 text-xs leading-relaxed text-amber-800">
              Staff roles can see every order. Changing your own role can remove
              your admin access immediately.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setFormOpen((open) => !open);
              setCreateError(null);
              setCreateMessage(null);
            }}
            className="btn btn-outline btn-sm shrink-0"
          >
            {formOpen ? "Close form" : "Create staff account"}
          </button>
        </div>

        {formOpen && (
          <form
            onSubmit={handleCreateStaff}
            className="mt-4 grid gap-3 border-t border-espresso/10 pt-4 sm:grid-cols-2"
          >
            <div>
              <label htmlFor="staff-name" className="label">
                Full name
              </label>
              <input
                id="staff-name"
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                required
                className="input"
                placeholder="Meron Bekele"
              />
            </div>
            <div>
              <label htmlFor="staff-email" className="label">
                Email
              </label>
              <input
                id="staff-email"
                type="email"
                value={newEmail}
                onChange={(event) => setNewEmail(event.target.value)}
                required
                className="input"
                placeholder="meron@example.com"
              />
            </div>
            <div>
              <label htmlFor="staff-phone" className="label">
                Phone (optional)
              </label>
              <input
                id="staff-phone"
                value={newPhone}
                onChange={(event) => setNewPhone(event.target.value)}
                className="input"
                placeholder="+251 9…"
              />
            </div>
            <div>
              <label htmlFor="staff-password" className="label">
                Temporary password
              </label>
              <input
                id="staff-password"
                type="text"
                value={tempPassword}
                onChange={(event) => setTempPassword(event.target.value)}
                required
                minLength={8}
                className="input"
                placeholder="At least 8 characters"
              />
              <p className="mt-1 text-[11px] text-espresso/40">
                Share it once, then ask them to change it from Account.
              </p>
            </div>
            <div>
              <label htmlFor="staff-role" className="label">
                Role
              </label>
              <select
                id="staff-role"
                value={newRole}
                onChange={(event) => setNewRole(event.target.value as Role)}
                className="input"
              >
                {STAFF_ROLES.map((role) => (
                  <option key={role} value={role}>
                    {ROLE_LABELS[role]}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-end">
              <button
                type="submit"
                className="btn btn-primary btn-sm"
                disabled={creating}
              >
                {creating ? "Creating…" : "Create account"}
              </button>
            </div>
          </form>
        )}

        {createError && (
          <p className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {createError}
          </p>
        )}
        {createMessage && (
          <p className="mt-3 rounded-xl border border-sage/30 bg-sage/10 px-4 py-3 text-sm text-espresso/75">
            {createMessage}
          </p>
        )}
      </section>

      {error && (
        <p className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </p>
      )}

      <section className="card mt-6 overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-espresso/10 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="font-display text-xl">
            All accounts{" "}
            <span className="font-sans text-sm text-espresso/40">
              ({filtered.length})
            </span>
          </h2>
          <div className="flex w-full flex-col gap-2 sm:max-w-sm sm:flex-row">
            <select
              value={roleFilter}
              onChange={(event) =>
                setRoleFilter(event.target.value as Role | "all")
              }
              className="input py-2 text-xs sm:max-w-[9.5rem]"
              aria-label="Filter by role"
            >
              <option value="all">All roles</option>
              {ROLES.map((role) => (
                <option key={role} value={role}>
                  {ROLE_LABELS[role]}
                </option>
              ))}
            </select>
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search name or email…"
              className="input py-2 text-xs"
              aria-label="Search users"
            />
          </div>
        </div>

        {loading ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 5 }).map((_, index) => (
              <div
                key={index}
                className="h-14 animate-pulse rounded-xl bg-espresso/5"
              />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-espresso/50">
            No users match that search or role filter.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px]">
              <thead className="bg-espresso/[0.03]">
                <tr>
                  <th className="table-head">Name</th>
                  <th className="table-head">Email</th>
                  <th className="table-head">Joined</th>
                  <th className="table-head">Role</th>
                  <th className="table-head">Change role</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-espresso/10">
                {filtered.map((profile) => (
                  <tr key={profile.id} className="hover:bg-espresso/[0.02]">
                    <td className="table-cell">
                      <p className="font-semibold">
                        {profile.full_name || "Unnamed user"}
                      </p>
                      {profile.phone && (
                        <p className="text-xs text-espresso/40">
                          {profile.phone}
                        </p>
                      )}
                    </td>
                    <td className="table-cell text-espresso/55">
                      {profile.email ?? "—"}
                    </td>
                    <td className="table-cell text-espresso/55">
                      {formatDate(profile.created_at)}
                    </td>
                    <td className="table-cell">
                      <span className={`badge ${roleStyles[profile.role]}`}>
                        {ROLE_LABELS[profile.role]}
                      </span>
                    </td>
                    <td className="table-cell">
                      <select
                        value={profile.role}
                        disabled={updatingId === profile.id}
                        onChange={(event) =>
                          updateRole(profile, event.target.value as Role)
                        }
                        className="input max-w-[11rem] py-1.5 text-xs"
                        aria-label={`Role for ${profile.full_name || profile.email}`}
                      >
                        {ROLES.map((role) => (
                          <option key={role} value={role}>
                            {ROLE_LABELS[role]}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
