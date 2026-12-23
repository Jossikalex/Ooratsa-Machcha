import Link from "next/link";

export const metadata = {
  title: "Terms of service",
  description:
    "The rules for ordering from Ella Kitchen Café, using guest checkout and working in the staff portal.",
};

const sections = [
  {
    title: "Ordering",
    body: [
      "You must give accurate contact details. Orders may be refused or cancelled if we cannot reach you.",
      "Menu availability, prices and preparation times can change. If an item is unavailable we will contact you to substitute or cancel it.",
      "An order is accepted when the café confirms it. Prices are shown in Ethiopian Birr (ETB) and include applicable taxes unless stated otherwise.",
      "Dine-in orders require a valid table number. Takeaway orders must be collected from the counter.",
    ],
  },
  {
    title: "Payments",
    body: [
      "You can pay with cash or by CBE Birr or Telebirr mobile money. For mobile money, follow the instructions at checkout and enter the payment reference.",
      "We verify mobile-money payments manually. An order marked as paid means we have confirmed the transfer; a pending status means verification is still in progress.",
      "Refunds for cancelled or failed orders are returned to the original payment method where possible.",
    ],
  },
  {
    title: "Guest checkout",
    body: [
      "You may order without an account. Guest orders are accessible through a private link containing a random token.",
      "Keep the link private. Anyone who has it can see the order details for that order. If you lose the link, contact us with the order code and we will help where we can.",
      "Guest orders can be cancelled from the tracking page while they are still pending.",
    ],
  },
  {
    title: "Reviews and conduct",
    body: [
      "Reviews must reflect a genuine experience with a dish you ordered. We may hide or remove reviews that are abusive, misleading, spam or contain personal information.",
      "Do not attempt to disrupt the service, access another person's account or order, or misuse the staff portal.",
      "We may suspend accounts that repeatedly abuse the service or fail to pay for orders.",
    ],
  },
  {
    title: "Liability",
    body: [
      "We prepare food with care but cannot guarantee that dishes are free from every allergen. Tell us about allergies before ordering.",
      "To the extent permitted by law, our liability for an order is limited to the amount you paid for that order.",
      "Nothing in these terms limits rights you have under Ethiopian consumer protection law.",
    ],
  },
  {
    title: "Changes",
    body: [
      "We may update these terms as the café and the platform change. The version published on this page applies to new orders.",
      "If you continue to use the service after a change, you accept the updated terms.",
    ],
  },
];

export default function TermsPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <p className="eyebrow">Legal &amp; trust</p>
      <h1 className="mt-2 font-display text-4xl tracking-tight sm:text-5xl">
        Terms of service
      </h1>
      <p className="mt-3 text-sm text-espresso/50">
        Last updated: 8 December 2026
      </p>
      <p className="mt-6 text-base leading-relaxed text-espresso/65">
        These terms apply when you order from Ella Kitchen Café online, use a
        guest tracking link, or sign in to the staff portal.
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
        <h2 className="font-display text-2xl tracking-tight">Questions?</h2>
        <p className="mt-2 text-sm leading-relaxed text-espresso/65">
          Contact the café through the{" "}
          <Link
            href="/contact"
            className="font-semibold text-coffee hover:underline"
          >
            contact page
          </Link>{" "}
          or email{" "}
          <a
            href="mailto:hello@ellakitchencafe.com"
            className="font-semibold text-coffee hover:underline"
          >
            hello@ellakitchencafe.com
          </a>
          .
        </p>
      </section>

      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/privacy" className="btn btn-outline btn-sm">
          Privacy policy
        </Link>
        <Link href="/menu" className="btn btn-ghost btn-sm">
          Back to the menu
        </Link>
      </div>
    </div>
  );
}
