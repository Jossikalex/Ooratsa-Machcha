import Link from "next/link";

export const metadata = {
  title: "Contact",
  description:
    "Visit, call or email Ella Kitchen Café — and get help with an order.",
};

const details = [
  {
    label: "Visit",
    value: "Bole Road, near Edna Mall, Addis Ababa",
    hint: "Look for the warm wooden façade and the coffee sign.",
    href: "https://www.openstreetmap.org/search?query=Bole%20Road%20Addis%20Ababa",
    cta: "Open in maps",
  },
  {
    label: "Call",
    value: "+251 91 234 5678",
    hint: "Daily from 8:00 to 22:00. For an active order, the latest status is on your order page.",
    href: "tel:+251912345678",
    cta: "Call the café",
  },
  {
    label: "Email",
    value: "hello@ellakitchencafe.com",
    hint: "We reply within one working day.",
    href: "mailto:hello@ellakitchencafe.com",
    cta: "Send an email",
  },
];

const hours = [
  { day: "Monday – Friday", time: "8:00 – 22:00" },
  { day: "Saturday", time: "8:00 – 23:00" },
  { day: "Sunday", time: "9:00 – 21:00" },
];

export default function ContactPage() {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <div className="max-w-3xl">
        <p className="eyebrow">Come say hello</p>
        <h1 className="mt-2 section-title sm:text-5xl">
          Contact Ella Kitchen Café
        </h1>
        <p className="mt-4 text-base leading-relaxed text-espresso/65 sm:text-lg">
          Questions about the menu or your account? Call us, email us, or drop by. For an order in progress, open the order page first — the latest status is there.
        </p>
      </div>

      <div className="mt-12 grid gap-6 sm:grid-cols-3">
        {details.map((item) => (
          <section key={item.label} className="card flex flex-col p-6 sm:p-8">
            <p className="eyebrow">
              {item.label}
            </p>
            <p className="mt-3 font-display text-2xl tracking-tight text-espresso sm:text-2xl">
              {item.value}
            </p>
            <p className="mt-3 flex-1 text-sm leading-relaxed text-espresso/60">
              {item.hint}
            </p>
            <a
              href={item.href}
              target={item.href.startsWith("http") ? "_blank" : undefined}
              rel={item.href.startsWith("http") ? "noreferrer" : undefined}
              className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-coffee transition-all duration-300 ease-expo hover:text-espresso"
            >
              <span>{item.cta}</span>
              <span className="transition-transform duration-300 ease-expo group-hover:translate-x-1">→</span>
            </a>
          </section>
        ))}
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
        <section className="card p-6 sm:p-8">
          <h2 className="font-display text-2xl tracking-tight text-espresso sm:text-3xl">Opening hours</h2>
          <dl className="mt-6 divide-y divide-espresso/10">
            {hours.map((row) => (
              <div
                key={row.day}
                className="flex items-center justify-between gap-4 py-3.5 text-sm sm:text-base"
              >
                <dt className="text-espresso/65">{row.day}</dt>
                <dd className="font-semibold text-espresso">{row.time}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-6 rounded-2xl bg-espresso/[0.03] p-4 text-xs sm:text-sm leading-relaxed text-espresso/65 border border-espresso/5">
            <span className="font-semibold text-espresso">Kitchen closing:</span> Kitchen closes 30 minutes before the café. Last orders are accepted one hour before closing.
          </div>
        </section>

        <section className="card p-6 sm:p-8">
          <h2 className="font-display text-2xl tracking-tight text-espresso sm:text-3xl">
            Order help
          </h2>
          <ul className="mt-6 space-y-4 text-sm text-espresso/70">
            <li className="flex gap-3">
              <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-caramel shadow-sm" />
              <span className="leading-relaxed">
                <span className="font-semibold text-espresso">
                  Track an order:
                </span>{" "}
                open the link from your order confirmation. Signed-in customers
                can also use{" "}
                <Link
                  href="/orders"
                  className="font-semibold text-coffee underline underline-offset-4 transition-colors hover:text-espresso"
                >
                  My orders
                </Link>
                .
              </span>
            </li>
            <li className="flex gap-3">
              <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-caramel shadow-sm" />
              <span className="leading-relaxed">
                <span className="font-semibold text-espresso">
                  Report a problem:
                </span>{" "}
                sign in and use{" "}
                <Link
                  href="/complaints"
                  className="font-semibold text-coffee underline underline-offset-4 transition-colors hover:text-espresso"
                >
                  Complaints
                </Link>{" "}
                so a manager can follow up.
              </span>
            </li>
            <li className="flex gap-3">
              <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-caramel shadow-sm" />
              <span className="leading-relaxed">
                <span className="font-semibold text-espresso">
                  Lost a guest link:
                </span>{" "}
                email us the order code (for example{" "}
                <span className="rounded-md bg-espresso/5 px-2 py-0.5 font-mono text-xs font-semibold text-espresso">#AB12CD34</span>) and the
                phone number you used.
              </span>
            </li>
            <li className="flex gap-3">
              <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-caramel shadow-sm" />
              <span className="leading-relaxed">
                <span className="font-semibold text-espresso">
                  Staff access:
                </span>{" "}
                managers and admins sign in at{" "}
                <Link
                  href="/staff"
                  className="font-semibold text-coffee underline underline-offset-4 transition-colors hover:text-espresso"
                >
                  the staff portal
                </Link>
                .
              </span>
            </li>
          </ul>
        </section>
      </div>

      <div className="mt-10 flex flex-wrap items-center gap-4">
        <Link href="/menu" className="btn btn-primary">
          Browse the menu
        </Link>
        <Link href="/privacy" className="btn btn-outline">
          Privacy policy
        </Link>
        <Link href="/terms" className="btn btn-ghost">
          Terms of service
        </Link>
      </div>

      <div className="mt-12 rounded-2xl border border-espresso/10 bg-white/50 p-6 backdrop-blur-sm">
        <p className="text-xs sm:text-sm leading-relaxed text-espresso/50">
          <span className="font-semibold text-espresso/70">Demo notice:</span> The address, phone number and email above are placeholders for the demo
          build. Replace them with the café&apos;s real contact details before
          launch.
        </p>
      </div>
    </div>
  );
}
