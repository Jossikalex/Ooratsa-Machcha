"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function WorkspaceNav({
  name,
  person,
  description,
  links,
}: {
  name: string;
  person: string;
  description: string;
  links: { href: string; label: string }[];
}) {
  const pathname = usePathname();
  return (
    <div className="workspace-nav lg:sticky lg:top-6">
      <p className="eyebrow">{name}</p>
      <p className="workspace-nav-title mt-2">{person}</p>
      <p className="workspace-nav-caption">{description}</p>
      <nav className="workspace-nav-links" aria-label={name}>
        {links.map((link) => (
          <Link key={link.href} href={link.href} className="workspace-nav-link" aria-current={pathname === link.href ? "page" : undefined}>
            {link.label}
          </Link>
        ))}
      </nav>
      <Link href="/menu" className="workspace-back">Back to the café</Link>
    </div>
  );
}
