import Link from "next/link";
import { OrderStatusBadge } from "@/components/order-status-badge";
import { TimeGreeting } from "@/components/time-greeting";
import { createClient } from "@/lib/supabase/server";
import type { Order } from "@/lib/types";
import {
  ORDER_TYPE_LABELS,
  formatCurrency,
  formatDateTime,
  orderCode,
} from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminOverviewPage() {
  const supabase = createClient();
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const [totalOrders, todayOrders, users, openComplaints, recentOrders] =
    await Promise.all([
      supabase.from("orders").select("id", { count: "exact", head: true }),
      supabase
        .from("orders")
        .select("total, status")
        .gte("created_at", startOfToday.toISOString()),
      supabase.from("profiles").select("id", { count: "exact", head: true }),
      supabase
        .from("complaints")
        .select("id", { count: "exact", head: true })
        .neq("status", "resolved"),
      supabase
        .from("orders")
        .select("id, total, status, order_type, table_number, created_at")
        .order("created_at", { ascending: false })
        .limit(8),
    ]);

  const todayRows = todayOrders.data ?? [];
  const todayRevenue = todayRows
    .filter((row) => row.status !== "cancelled")
    .reduce((sum, row) => sum + Number(row.total ?? 0), 0);

  const stats = [
    {
      label: "Revenue today",
      value: formatCurrency(todayRevenue),
      detail: `${todayRows.length} order${todayRows.length === 1 ? "" : "s"} today`,
    },
    {
      label: "Orders today",
      value: String(todayRows.length),
      detail: `${totalOrders.count ?? 0} all time`,
    },
    {
      label: "Open complaints",
      value: String(openComplaints.count ?? 0),
      detail: "Needs a manager",
    },
    {
      label: "Registered users",
      value: String(users.count ?? 0),
      detail: "Customers and staff",
    },
  ];

  const recent = (recentOrders.data ?? []) as Order[];

  return (
    <div>
      <header className="flex flex-col gap-4 mb-8 sm:flex-row sm:items-end sm:justify-between animate-fade-up">
        <div>
          <p className="eyebrow mb-2">Overview</p>
          <h1 className="section-title tracking-tight">
            <TimeGreeting />
          </h1>
          <p className="mt-2 text-base text-espresso/60 max-w-md">
            A quick look at how the café is doing today.
          </p>
        </div>
        <Link href="/admin/reports" className="btn btn-outline w-full sm:w-auto">
          View Detailed Reports
        </Link>
      </header>

      <section className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4 mb-10">
        {stats.map((stat, i) => (
          <div
            key={stat.label}
            className="card p-6 flex flex-col justify-between animate-fade-up"
            style={{ animationDelay: `${i * 100}ms` }}
          >
            <div>
              <p className="label mb-4">{stat.label}</p>
              <p className="stat-value">{stat.value}</p>
            </div>
            <p className="mt-4 text-xs font-medium text-espresso/40">
              {stat.detail}
            </p>
          </div>
        ))}
      </section>

      <div className="grid gap-8 lg:grid-cols-3">
        <section className="lg:col-span-2">
          <div className="card overflow-hidden animate-fade-up" style={{ animationDelay: "400ms" }}>
            <div className="flex items-center justify-between border-b border-espresso/10 px-6 py-5 bg-espresso/[0.01]">
              <h2 className="font-display text-xl text-espresso">Recent Orders</h2>
              <span className="badge bg-espresso/5 text-espresso/60">Latest 8</span>
            </div>

            {recent.length === 0 ? (
              <div className="px-6 py-16 text-center">
                <p className="text-sm text-espresso/50 italic">
                  No orders have been placed yet.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[600px]">
                  <thead>
                    <tr>
                      <th className="table-head pl-6">Order</th>
                      <th className="table-head">Placed</th>
                      <th className="table-head">Type</th>
                      <th className="table-head">Status</th>
                      <th className="table-head text-right pr-6">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-espresso/5">
                    {recent.map((order) => (
                      <tr key={order.id} className="group hover:bg-espresso/[0.01] transition-colors duration-200">
                        <td className="table-cell pl-6 font-semibold text-coffee">
                          {orderCode(order.id)}
                        </td>
                        <td className="table-cell text-espresso/60">
                          {formatDateTime(order.created_at)}
                        </td>
                        <td className="table-cell text-espresso/60">
                          <span className="flex flex-col">
                            <span>{ORDER_TYPE_LABELS[order.order_type]}</span>
                            {order.table_number && (
                              <span className="text-[10px] text-espresso/40">Table {order.table_number}</span>
                            )}
                          </span>
                        </td>
                        <td className="table-cell">
                          <OrderStatusBadge status={order.status} />
                        </td>
                        <td className="table-cell text-right pr-6 font-bold text-espresso">
                          {formatCurrency(order.total)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <div className="px-6 py-4 bg-espresso/[0.02] border-t border-espresso/5 text-center">
              <Link href="/admin/orders" className="text-xs font-semibold text-caramel hover:text-coffee transition-colors">
                View all orders →
              </Link>
            </div>
          </div>
        </section>

        <section className="space-y-4">
          <p className="eyebrow px-1">Quick Actions</p>
          {[
            {
              href: "/admin/categories",
              title: "Categories",
              description: "Group the menu into sections.",
              color: "bg-sage/10 text-sage",
            },
            {
              href: "/admin/foods",
              title: "Foods",
              description: "Add dishes, prices and availability.",
              color: "bg-caramel/10 text-caramel",
            },
            {
              href: "/admin/users",
              title: "Users",
              description: "Assign manager and admin roles.",
              color: "bg-coffee/10 text-coffee",
            },
            {
              href: "/admin/reports",
              title: "Reports",
              description: "Revenue, top sellers and order mix.",
              color: "bg-espresso/10 text-espresso",
            },
          ].map((action, i) => (
            <Link
              key={action.href}
              href={action.href}
              className="card group p-5 flex items-start gap-4 animate-fade-up"
              style={{ animationDelay: `${500 + (i * 100)}ms` }}
            >
              <div className={`mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${action.color}`}>
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                </svg>
              </div>
              <div>
                <p className="font-display text-lg group-hover:text-caramel transition-colors">
                  {action.title}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-espresso/50">
                  {action.description}
                </p>
              </div>
            </Link>
          ))}
        </section>
      </div>
    </div>
    </div>
  );
}
