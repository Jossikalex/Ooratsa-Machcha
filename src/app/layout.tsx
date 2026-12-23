import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { Navbar } from "@/components/navbar";
import { CartProvider } from "@/lib/cart-context";

export const metadata: Metadata = {
  title: {
    default: "Ella Kitchen Café — Coffee, kitchen and community",
    template: "%s · Ella Kitchen Café",
  },
  description:
    "Browse the menu, order ahead and follow your order live. Ella Kitchen Café is a full café platform for customers and staff.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <CartProvider>
          <Navbar />
          <main>{children}</main>
          <footer className="site-footer">
            <div className="mx-auto w-full max-w-[1440px] px-5 py-10 sm:px-[5vw]">
              <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="font-display text-2xl">
                    Ella Kitchen Café
                  </p>
                  <p className="mt-1 text-sm text-cream/75">
                    Bole Road, Addis Ababa
                  </p>
                </div>
                <nav className="flex flex-wrap gap-x-5 gap-y-2 text-sm" aria-label="Footer navigation">
                  <a href="/menu" className="hover:text-espresso">
                    Menu
                  </a>
                  <a href="/contact" className="hover:text-espresso">
                    Contact
                  </a>
                  <a href="/privacy" className="hover:text-espresso">
                    Privacy
                  </a>
                  <a href="/terms" className="hover:text-espresso">
                    Terms
                  </a>
                  <Link href="/register" className="hover:text-espresso">
                    Sign up
                  </Link>
                  <a href="/staff" className="hover:text-espresso">
                    Staff portal
                  </a>
                </nav>
              </div>
              <p className="mt-8 border-t border-cream/20 pt-5 text-xs text-cream/70">
                © {new Date().getFullYear()} Ella Kitchen Café. Prices in
                Ethiopian Birr.
              </p>
            </div>
          </footer>
        </CartProvider>
      </body>
    </html>
  );
}
