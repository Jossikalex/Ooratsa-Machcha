"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CartDrawer } from "@/components/cart-drawer";
import { createClient } from "@/lib/supabase/client";
import type { Profile } from "@/lib/types";
import { roleHome } from "@/lib/roles";

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    let active = true;
    const supabase = createClient();
    async function loadProfile() {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        const { data } = user
          ? await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle()
          : { data: null };
        if (active) setProfile((data as Profile | null) ?? null);
      } catch {
        if (active) setProfile(null);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadProfile();
    setMenuOpen(false);
    return () => { active = false; };
  }, [pathname]);

  async function handleSignOut() {
    try {
      await createClient().auth.signOut();
    } catch {
      // Return to the café home page if the request fails.
    }
    setProfile(null);
    setMenuOpen(false);
    router.push("/");
    router.refresh();
  }

  const isStaff = !!profile && profile.role !== "customer";
  const links = profile && isStaff
    ? [{ href: roleHome(profile.role), label: "Dashboard" }]
    : [
        { href: "/menu", label: "Menu" },
        { href: "/contact", label: "Visit us" },
        ...(profile ? [{ href: "/orders", label: "My orders" }, { href: "/account", label: "Account" }] : []),
      ];

  return (
    <header className="site-header">
      <div className="site-nav">
        <Link href="/" className="brand-lockup" aria-label="Ella Kitchen Café home">
          <span className="brand-symbol" aria-hidden="true">
            <svg viewBox="0 0 32 32" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M6 13h17v6a7 7 0 0 1-7 7h-3a7 7 0 0 1-7-7zM23 14h2a3.5 3.5 0 0 1 0 7h-2M9 28h14M11 9c-2-2 2-3 0-5m5 5c-2-2 2-3 0-5" />
            </svg>
          </span>
          <span><span className="brand-name">Ella Kitchen Café</span><span className="brand-place">Addis Ababa</span></span>
        </Link>

        <nav className="hidden items-center gap-3 md:flex" aria-label="Main navigation">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className="nav-link" aria-current={pathname === link.href || pathname.startsWith(link.href + "/") ? "page" : undefined}>
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="nav-account">
          {!isStaff && <CartDrawer />}
          {!loading && (profile ? (
            <button type="button" onClick={handleSignOut} className="nav-login hidden sm:block">Sign out</button>
          ) : (
            <Link href="/login" className="nav-login">Log in</Link>
          ))}
          <button type="button" className="mobile-nav-toggle md:hidden" aria-label={menuOpen ? "Close navigation" : "Open navigation"} aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>
            <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
              <path d={menuOpen ? "M6 6l12 12M18 6 6 18" : "M4 7h16M4 12h16M4 17h16"} />
            </svg>
          </button>
        </div>
      </div>
      {menuOpen && (
        <nav className="mobile-nav md:hidden" aria-label="Mobile navigation">
          {links.map((link) => <Link key={link.href} href={link.href} className="nav-link">{link.label}</Link>)}
          {!profile && <Link href="/login" className="nav-link">Log in</Link>}
          {!profile && <Link href="/register" className="nav-link">Create account</Link>}
          {profile && <button type="button" className="nav-link text-left sm:hidden" onClick={handleSignOut}>Sign out</button>}
        </nav>
      )}
    </header>
  );
}
