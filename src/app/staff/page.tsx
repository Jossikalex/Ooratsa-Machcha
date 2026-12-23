import Link from "next/link";
import { AuthForm } from "@/components/auth-form";
import { AuthFrame } from "@/components/auth-frame";

export const metadata = { title: "Staff portal" };

export default function StaffLoginPage() {
  return (
    <AuthFrame staff title="Staff workspace" description="Sign in to your café workspace.">
      <AuthForm staffOnly title="Staff sign in" subtitle="For café staff." showRegisterLink={false} />
      <p className="mt-6 text-sm text-espresso/65">
        Customer? <Link href="/login" className="font-semibold text-coffee hover:underline">Log in here</Link>
      </p>
    </AuthFrame>
  );
}
