import { AuthForm } from "@/components/auth-form";
import { AuthFrame } from "@/components/auth-frame";

export const metadata = { title: "Log in" };

export default function LoginPage() {
  return (
    <AuthFrame title="Your café account" description="Order ahead and follow your orders from one place.">
      <AuthForm title="Log in" subtitle="Sign in to your account." />
    </AuthFrame>
  );
}
