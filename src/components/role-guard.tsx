import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Role } from "@/lib/types";
import { roleHome } from "@/lib/roles";

interface RoleGuardProps {
  allow: Role[];
  children: React.ReactNode;
}

export async function RoleGuard({ allow, children }: RoleGuardProps) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  const role = (data?.role as Role | undefined) ?? null;

  if (!role) redirect("/login");
  if (!allow.includes(role)) redirect(roleHome(role));

  return <>{children}</>;
}
