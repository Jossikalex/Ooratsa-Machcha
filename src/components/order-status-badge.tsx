import type { OrderStatus } from "@/lib/types";
import { ORDER_STATUS_LABELS, cn } from "@/lib/utils";

const styles: Record<OrderStatus, string> = {
  pending: "bg-amber-100 text-amber-800",
  confirmed: "bg-sky-100 text-sky-800",
  preparing: "bg-orange-100 text-orange-800",
  ready: "bg-emerald-100 text-emerald-800",
  completed: "bg-stone-200 text-stone-700",
  cancelled: "bg-rose-100 text-rose-700",
};

export function OrderStatusBadge({
  status,
  className,
}: {
  status: OrderStatus;
  className?: string;
}) {
  return (
    <span className={cn("badge", styles[status], className)}>
      {ORDER_STATUS_LABELS[status]}
    </span>
  );
}
