import type { Role } from "./types";

export const ROLES: Role[] = ["customer", "admin", "manager"];

export const ROLE_LABELS: Record<Role, string> = {
  customer: "Customer",
  admin: "Administrator",
  manager: "Manager",
};

export const ROLE_HOME: Record<Role, string> = {
  customer: "/menu",
  admin: "/admin",
  manager: "/manager",
};

export const STAFF_ROLES: Role[] = ["admin", "manager"];

export function isStaffRole(role: Role | null | undefined): boolean {
  return !!role && STAFF_ROLES.includes(role);
}

export function roleHome(role: Role | null | undefined): string {
  if (!role) return "/menu";
  return ROLE_HOME[role] ?? "/menu";
}
