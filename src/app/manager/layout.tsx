import { RoleGuard } from "@/components/role-guard";
import { WorkspaceNav } from "@/components/workspace-nav";
import { getCurrentProfile } from "@/lib/supabase/server";

const links = [
  { href: "/manager", label: "Floor overview" },
  { href: "/manager/complaints", label: "Complaints" },
];

export default async function ManagerLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await getCurrentProfile();
  return (
    <RoleGuard allow={["manager", "admin"]}>
      <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 lg:flex-row">
          <aside className="lg:w-60 lg:shrink-0">
            <WorkspaceNav name="Manager workspace" person={profile?.full_name || "Manager"} description="Floor and customers" links={links} />
          </aside>
          <section className="min-w-0 flex-1">{children}</section>
        </div>
      </div>
    </RoleGuard>
  );
}
