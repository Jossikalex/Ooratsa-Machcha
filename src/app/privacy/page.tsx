import Link from "next/link";

export const metadata = {
  title: "Privacy policy",
  description:
    "How Ella Kitchen Café collects, uses and protects your personal information.",
};

const sections = [
  {
    title: "What we collect",
    body: [
      "Account details such as your name, email address, phone number and password (stored as a secure hash by our authentication provider).",
      "Order details including the dishes you choose, table number, notes, and payment reference.",
      "Payment information you give us, such as the mobile-money reference for a CBE Birr or Telebirr transfer. We never store full card numbers or mobile-money PINs.",
      "Reviews, ratings and complaints you submit, together with your display name.",
      "Basic technical data needed to run the site, such as your browser session and the pages you open. Your cart is stored in your browser, not on our servers.",
    ],
  },
  {
    title: "Why we use it",
    body: [
      "To prepare, fulfil and deliver your orders, and to show you live order status.",
      "To contact you about your order — for example when something is unavailable or when an order is cancelled.",
      "To keep the café running safely: managing staff roles, reconciling payments and producing sales reports.",
      "To improve the menu and service using aggregated ratings and honest feedback.",
      "To meet legal, tax and accounting obligations in Ethiopia.",
    ],
  },
  {
    title: "Who can see your data",
    body: [
      "Customers can see only their own orders, complaints and profile. Guests can see an individual order only through its private tracking link.",
      "Café staff see the information needed for their role: managers see orders, and administrators manage accounts and reports.",
      "We use trusted service providers for hosting, authentication and email services. They process data on our instructions.",
      "We do not sell your personal information.",
    ],
  },
  {
    title: "How long we keep it",
    body: [
      "Order and payment records are kept for as long as needed for accounting, tax and dispute resolution.",
      "Reviews stay on the menu unless you ask us to remove them or we moderate them for policy reasons.",
      "You may ask us to delete your account. We will remove your profile and personal details, while retaining anonymised order records where the law requires them.",
    ],
  },
  {
    title: "Your choices",
    body: [
      "You can update your name, phone and password from your account page at any time.",
      "You can ask for a copy of your data, or ask us to correct or delete it, by contacting us.",
      "You can turn on two-factor authentication for extra protection when signing in.",
      "You can order as a guest without creating an account. Guest orders are protected by a private tracking link — keep that link safe, because anyone with it can view the order.",
    ],
  },
  {
    title: "Security",
    body: [
      "Access is enforced at the database level with row level security, so signed-in users can only reach the records their role allows.",
      "Sensitive staff actions require an authenticated staff account. We recommend every staff member enables two-factor authentication.",
      "No system is perfectly secure. If you believe your account has been compromised, contact us immediately and change your password.",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <p className="eyebrow">Legal &amp; trust</p>
      <h1 className="mt-2 font-display text-4xl tracking-tight sm:text-5xl">
        Privacy policy
      </h1>
      <p className="mt-3 text-sm text-espresso/50">
        Last updated: 8 December 2026
      </p>
      <p className="mt-6 text-base leading-relaxed text-espresso/65">
        Ella Kitchen Café respects your privacy. This page explains what we
        collect when you browse the menu, place an order or work in the staff
        portal, and the choices you have.
      </p>

      <div className="mt-10 space-y-8">
        {sections.map((section) => (
          <section key={section.title}>
            <h2 className="font-display text-2xl tracking-tight">
              {section.title}
            </h2>
            <ul className="mt-3 space-y-2">
              {section.body.map((line) => (
                <li
                  key={line}
                  className="flex gap-2.5 text-sm leading-relaxed text-espresso/65"
                >
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-caramel" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <section className="mt-10 rounded-2xl border border-espresso/10 bg-white/60 p-5">
        <h2 className="font-display text-2xl tracking-tight">Contact us</h2>
        <p className="mt-2 text-sm leading-relaxed text-espresso/65">
          Questions about your data? Email{" "}
          <a
            href="mailto:privacy@ellakitchencafe.com"
            className="font-semibold text-coffee hover:underline"
          >
            privacy@ellakitchencafe.com
          </a>{" "}
          or visit the{" "}
          <Link
            href="/contact"
            className="font-semibold text-coffee hover:underline"
          >
            contact page
          </Link>
          .
        </p>
      </section>

      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/terms" className="btn btn-outline btn-sm">
          Terms of service
        </Link>
        <Link href="/menu" className="btn btn-ghost btn-sm">
          Back to the menu
        </Link>
      </div>
    </div>
  );
}
