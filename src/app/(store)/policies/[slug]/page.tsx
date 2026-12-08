import { notFound } from 'next/navigation'

const POLICIES: Record<string, { title: string; updated: string; sections: { heading: string; body: string[] }[] }> = {
  'shipping-returns': {
    title: 'Shipping & Returns',
    updated: 'Last updated: December 2025',
    sections: [
      {
        heading: 'Dispatch & Delivery',
        body: [
          'Every Sri Vrinda piece is hand-finished to order. After your complimentary sizing call, crafting takes 5–7 working days before dispatch. Accessories and free-size sarees ship within 48 hours.',
          'All shipments are fully insured and dispatched via Blue Dart / Delhivery with live tracking. You will receive the AWB number on email and WhatsApp as soon as your order leaves the atelier.',
          'Complimentary shipping applies on all orders above ₹999. Orders below ₹999 carry a flat ₹149 handling fee.',
        ],
      },
      {
        heading: 'Returns',
        body: [
          'You may return any unworn piece within 7 days of delivery — tags and packaging intact. Raised requests are confirmed within 24 hours and pickups are scheduled within 48 hours.',
          'Once the piece reaches the atelier and passes quality check, refunds are issued to the original payment method within 5–7 business days. For Cash on Delivery orders, refunds are made via UPI or bank transfer.',
          'Customised or bespoke-altered pieces are eligible for exchange or store credit, not cash refund, as each is crafted specifically for you.',
        ],
      },
      {
        heading: 'Exchanges',
        body: [
          'Size exchanges are always free — and rare, because every order is made to your measurements after the sizing call.',
          'For a different silhouette or colourway, we offer one complimentary exchange per order within 15 days, subject to availability.',
        ],
      },
      {
        heading: 'Damaged or Wrong Item',
        body: [
          'If a piece arrives damaged or is not what you ordered, contact us within 48 hours of delivery with photographs. We arrange an immediate replacement or full refund — including both-way shipping.',
        ],
      },
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    updated: 'Last updated: December 2025',
    sections: [
      {
        heading: 'What we collect',
        body: [
          'Account basics (name, email, phone), delivery addresses, measurements you share during sizing calls, order history, and anonymised browsing behaviour on this site.',
          'Payments are processed by Razorpay. We never see or store your card details, UPI PINs or bank credentials.',
        ],
      },
      {
        heading: 'How we use it',
        body: [
          'To craft and deliver your order, to keep you updated on its journey, to provide sizing and styling advice, and — only if you opt in — to send you the Sri Vrinda Circle newsletter.',
          'We share data only with the courier partner delivering your order and the payment gateway processing it. We never sell your data to anyone.',
        ],
      },
      {
        heading: 'Your rights',
        body: [
          'You may request a copy, correction or complete deletion of your data anytime by writing to info@srivrinda.com. Account deletion removes personal data associated with your profile; order records are retained as required by tax law.',
        ],
      },
    ],
  },
  terms: {
    title: 'Terms of Service',
    updated: 'Last updated: December 2025',
    sections: [
      {
        heading: 'The craft',
        body: [
          'Product photographs are shot in natural light; slight tonal variation between screen and fabric is inherent to handcrafted textiles and does not qualify as a defect.',
          'Each hand-embroidered piece is unique — minor irregularities in embroidery are signatures of the human hand, not flaws.',
        ],
      },
      {
        heading: 'Pricing & payment',
        body: [
          'All prices are in Indian Rupees and include GST where applicable. Online payments are processed via Razorpay; Cash on Delivery is available on eligible pin codes.',
          'Orders awaiting payment beyond 48 hours may be auto-cancelled; inventory is released back to the atelier.',
        ],
      },
      {
        heading: 'Order cancellation',
        body: [
          'You may cancel any order before it is shipped — full refund, no questions asked. Post-dispatch, the 7-day return policy applies.',
        ],
      },
      {
        heading: 'Intellectual property',
        body: [
          'All designs, photographs and text on this site belong to SriVrinda Fashion. Reproduction without written permission is prohibited.',
        ],
      },
    ],
  },
}

export function generateStaticParams() {
  return Object.keys(POLICIES).map(slug => ({ slug }))
}

export default async function PolicyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const policy = POLICIES[slug]
  if (!policy) notFound()

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-12 sm:py-16">
      <span className="text-xs uppercase tracking-luxe text-gold-dark">Client care</span>
      <h1 className="mt-3 font-display text-3xl sm:text-4xl">{policy.title}</h1>
      <p className="mt-2 text-xs text-muted-foreground">{policy.updated}</p>
      <div className="mt-10 space-y-10">
        {policy.sections.map(s => (
          <section key={s.heading}>
            <h2 className="font-display text-xl">{s.heading}</h2>
            <div className="mt-3 space-y-3">
              {s.body.map((p, i) => (
                <p key={i} className="text-sm leading-7 text-muted-foreground">{p}</p>
              ))}
            </div>
          </section>
        ))}
      </div>
      <p className="mt-12 border-t border-border/70 pt-6 text-xs text-muted-foreground">
        Questions about this policy? Write to <a href="mailto:info@srivrinda.com" className="text-gold-dark underline underline-offset-2">info@srivrinda.com</a>.
      </p>
    </div>
  )
}
