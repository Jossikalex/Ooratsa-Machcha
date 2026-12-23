import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { createClient, getCurrentProfile } from "@/lib/supabase/server";
import type { Role } from "@/lib/types";

const STAFF_ROLES: Role[] = ["admin", "manager"];

interface StaffPayload {
  full_name?: string;
  email?: string;
  password?: string;
  phone?: string;
  role?: string;
}

export async function POST(request: Request) {
  const { profile } = await getCurrentProfile();

  if (!profile || profile.role !== "admin") {
    return NextResponse.json(
      { error: "Only administrators can create staff accounts." },
      { status: 403 }
    );
  }

  let payload: StaffPayload;
  try {
    payload = (await request.json()) as StaffPayload;
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const fullName = (payload.full_name ?? "").trim();
  const email = (payload.email ?? "").trim().toLowerCase();
  const password = payload.password ?? "";
  const phone = (payload.phone ?? "").trim();
  const role = payload.role as Role;

  if (fullName.length < 2) {
    return NextResponse.json(
      { error: "Enter the staff member's full name." },
      { status: 400 }
    );
  }

  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return NextResponse.json(
      { error: "Enter a valid email address." },
      { status: 400 }
    );
  }

  if (password.length < 8) {
    return NextResponse.json(
      { error: "The temporary password must be at least 8 characters." },
      { status: 400 }
    );
  }

  if (!STAFF_ROLES.includes(role)) {
    return NextResponse.json(
      { error: "Choose a staff role." },
      { status: 400 }
    );
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    return NextResponse.json(
      { error: "Supabase is not configured on the server." },
      { status: 500 }
    );
  }

  // A throwaway client keeps the admin's session untouched while creating the
  // new auth user with the public anon key.
  const authClient = createSupabaseClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });

  const { data, error } = await authClient.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: fullName,
        phone: phone || null,
      },
    },
  });

  const alreadyRegistered =
    !!error && /already registered|already exists/i.test(error.message);
  const duplicate = data.user?.identities?.length === 0;

  if (error && !alreadyRegistered) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  // The profile row is created by a trigger. Look it up by email so both new
  // and pre-existing accounts can be promoted in one step.
  const admin = createClient();
  const { data: profileRow, error: lookupError } = await admin
    .from("profiles")
    .select("id, role")
    .eq("email", email)
    .maybeSingle();

  if (lookupError) {
    return NextResponse.json({ error: lookupError.message }, { status: 400 });
  }

  const targetId = profileRow?.id ?? data.user?.id;

  if (!targetId) {
    return NextResponse.json(
      {
        error:
          "The account was created but its profile is not ready yet. Refresh and set the role from the list.",
      },
      { status: 409 }
    );
  }

  const { error: roleError } = await admin
    .from("profiles")
    .update({ role })
    .eq("id", targetId);

  if (roleError) {
    return NextResponse.json({ error: roleError.message }, { status: 400 });
  }

  const message = alreadyRegistered || duplicate
    ? `Existing account for ${email} was given the ${role} role. They can reset their password from the login page if needed.`
    : `Staff account created for ${email}. If email confirmation is enabled, they must confirm before signing in; otherwise they can log in with the temporary password now.`;

  return NextResponse.json({ ok: true, message });
}
