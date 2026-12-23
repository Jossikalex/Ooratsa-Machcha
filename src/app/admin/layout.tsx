import { RoleGuard } from "@/components/role-guard";
import { WorkspaceNav } from "@/components/workspace-nav";
import { getCurrentProfile } from "@/lib/supabase/server";

const links = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/categories", label: "Categories" },
  { href: "/admin/foods", label: "Foods" },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/reviews", label: "Reviews" },
  { href: "/admin/users", label: "Users" },
  { href: "/admin/reports", label: "Reports" },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await getCurrentProfile();
  return (
    <RoleGuard allow={["admin"]}>
      <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 lg:flex-row">
          <aside className="lg:w-60 lg:shrink-0">
            <WorkspaceNav name="Admin workspace" person={profile?.full_name || "Administrator"} description="Café management" links={links} />
          </aside>
          <section className="min-w-0 flex-1">{children}</section>
        </div>
      </div>
    </RoleGuard>
  );
}
