interface LegalPageProps {
  mode: 'privacy' | 'terms';
}

export function LegalPage({ mode }: LegalPageProps) {
  return (
    <div className="pt-[72px] bg-[#F5F0E6] text-[#171A17] min-h-screen">
      <section className="max-w-3xl mx-auto px-6 md:px-10 py-20 md:py-24 space-y-8">
        <p className="text-[11px] tracking-[0.22em] uppercase text-[#72523B]">
          {mode === 'privacy' ? 'Privacy Policy' : 'Terms & Safety Notice'}
        </p>
        <h1 className="font-serif text-[clamp(2.4rem,4.5vw,3.6rem)] leading-[1.08] text-[#102B20]">
          {mode === 'privacy' ? 'How We Handle Your Information' : 'Riding Terms & Safety Disclaimer'}
        </h1>

        {mode === 'privacy' ? (
          <div className="space-y-6 text-[15px] text-[#171A17]/80 leading-[1.82]">
            <p>
              Flame Tree Stables collects only the personal details you intentionally submit through
              our booking enquiry or contact forms—such as your name, email address, phone number,
              preferred activity, and riding notes.
            </p>
            <p>
              Submitted enquiries are stored securely in a restricted database accessible solely to
              verified Flame Tree Stables administrators for the purpose of responding to your request
              and coordinating visits. We never sell or publicly publish guest contact information.
            </p>
            <p>
              You may request correction or deletion of your enquiry details at any time by
              contacting the stable team directly through the details on our Contact page.
            </p>
          </div>
        ) : (
          <div className="space-y-6 text-[15px] text-[#171A17]/80 leading-[1.82]">
            <p>
              <strong>Enquiries are not confirmed bookings.</strong> Submitting the booking form
              records your request for review. Sessions, lesson availability, pricing, and suitable
              horses are confirmed only by direct reply from the Flame Tree Stables team.
            </p>
            <p>
              <strong>Equestrian safety disclaimer.</strong> Horse riding and spending time around
              horses involve inherent physical risks and cannot be guaranteed risk-free. All riders
              and visitors must comply with instructor directions, safety briefings, attire guidance,
              and supervision requirements.
            </p>
            <p>
              Any published age limits, weight guidance, or policy updates are subject to direct
              confirmation by Flame Tree Stables management.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
