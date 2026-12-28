import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Check, MapPin, MessageCircle, ExternalLink } from 'lucide-react';
import { submitGeneralInquiry } from '../lib/dataService';
import { SiteSettings } from '../types';

const inquirySchema = z.object({
  fullName: z.string().trim().min(2, 'Please enter your name').max(120),
  email: z.string().trim().email('Please enter a valid email address').max(160),
  phone: z.string().max(40).optional(),
  subject: z.string().trim().min(2, 'Please add a subject').max(140),
  message: z.string().trim().min(5, 'Please write a short message').max(2000),
});

type InquiryValues = z.infer<typeof inquirySchema>;

interface ContactPageProps {
  settings: SiteSettings;
  onOpenBooking: () => void;
}

export function ContactPage({ settings, onOpenBooking }: ContactPageProps) {
  const [sentRef, setSentRef] = useState<string | null>(null);
  const [sendError, setSendError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<InquiryValues>({
    resolver: zodResolver(inquirySchema) as never,
    defaultValues: { fullName: '', email: '', phone: '', subject: '', message: '' },
  });

  const onSubmit = async (values: InquiryValues) => {
    setSendError(null);
    try {
      const res = await submitGeneralInquiry(values);
      setSentRef(res.reference);
      reset();
    } catch {
      setSendError('Could not submit your message right now. Please try WhatsApp instead.');
    }
  };

  const waDigits = settings.whatsappNumber.replace(/\D/g, '');
  const mapsQuery = encodeURIComponent(
    settings.theme?.mapQuery || 'Flame Tree Stables, Kijabijo, Gayaza, Uganda'
  );

  return (
    <div className="pt-[72px] bg-[#F5F0E6] text-[#171A17] min-h-screen">
      <section className="max-w-[1360px] mx-auto px-6 md:px-10 py-20 md:py-24">
        <p className="text-[11px] tracking-[0.22em] uppercase text-[#72523B] mb-4">Contact</p>
        <h1 className="font-serif text-[clamp(2.6rem,5vw,4.2rem)] leading-[1.06] text-[#102B20] max-w-3xl mb-6">
          Visit Flame Tree Stables
        </h1>
        <p className="text-[15px] text-[#171A17]/75 leading-[1.8] max-w-2xl mb-14">
          Reach out for lesson enquiries, countryside ride availability, directions from Kampala,
          or private group visits.
        </p>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 pb-20 border-b border-[#102B20]/15">
          {/* Contact details */}
          <div className="lg:col-span-5 space-y-8">
            <div className="space-y-2 border-t border-[#102B20]/15 pt-5">
              <p className="text-[11px] tracking-[0.18em] uppercase text-[#72523B]">Address</p>
              <p className="font-serif text-2xl text-[#102B20] leading-snug">{settings.address}</p>
              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${mapsQuery}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs tracking-[0.12em] uppercase text-[#72523B] underline underline-offset-4 pt-1 hover:text-[#102B20]"
              >
                <MapPin className="w-3.5 h-3.5" /> Get Directions in Google Maps
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>

            <div className="space-y-2 border-t border-[#102B20]/15 pt-5">
              <p className="text-[11px] tracking-[0.18em] uppercase text-[#72523B]">
                Phone & WhatsApp
              </p>
              <p className="text-lg text-[#102B20] font-medium">
                <a
                  href={`https://wa.me/${waDigits}?text=${encodeURIComponent('Hello Flame Tree Stables, I would like to enquire about visiting.')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#72523B] transition-colors"
                >
                  {settings.phone}
                </a>
              </p>
              {!settings.phoneVerified && (
                <p className="text-xs text-[#72523B]">
                  Please message or call ahead to confirm current availability and directions.
                </p>
              )}
              <div className="flex flex-wrap gap-3 pt-2">
                <a
                  href={`https://wa.me/${waDigits}?text=${encodeURIComponent('Hello Flame Tree Stables, I would like to enquire about horse riding.')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#102B20] text-[#F5F0E6] text-xs tracking-[0.12em] uppercase hover:bg-[#091B15] transition-colors"
                >
                  <MessageCircle className="w-4 h-4 text-[#C5A46D]" /> Message on WhatsApp
                </a>
                <button
                  type="button"
                  onClick={onOpenBooking}
                  className="px-5 py-2.5 border border-[#102B20]/25 text-[#102B20] text-xs tracking-[0.12em] uppercase hover:bg-[#EBE4D5] transition-colors cursor-pointer"
                >
                  Booking Form
                </button>
              </div>
            </div>

            <div className="space-y-2 border-t border-[#102B20]/15 pt-5">
              <p className="text-[11px] tracking-[0.18em] uppercase text-[#72523B]">Visiting Hours</p>
              <p className="text-sm text-[#171A17]/80 leading-relaxed">{settings.hoursNote}</p>
            </div>

            <div className="space-y-2 border-t border-[#102B20]/15 pt-5">
              <p className="text-[11px] tracking-[0.18em] uppercase text-[#72523B]">Social Media</p>
              <div className="flex flex-wrap gap-5 text-sm text-[#102B20]">
                {settings.facebookUrl && (
                  <a href={settings.facebookUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 hover:text-[#72523B]">
                    Facebook
                  </a>
                )}
                {settings.instagramUrl && (
                  <a href={settings.instagramUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 hover:text-[#72523B]">
                    Instagram
                  </a>
                )}
                {settings.tiktokUrl && (
                  <a href={settings.tiktokUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 hover:text-[#72523B]">
                    TikTok
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* General Enquiry Form */}
          <div className="lg:col-span-7 bg-white border border-[#102B20]/10 p-8 md:p-10">
            <h2 className="font-serif text-3xl text-[#102B20] mb-2">Send a Message</h2>
            <p className="text-xs text-[#72523B] mb-7">
              For riding date requests, use the Booking Form. For general questions, write to us below.
            </p>

            {sentRef ? (
              <div className="py-10 space-y-4">
                <div className="w-11 h-11 bg-[#102B20] text-[#C5A46D] flex items-center justify-center">
                  <Check className="w-5 h-5" />
                </div>
                <h3 className="font-serif text-2xl text-[#102B20]">Message Recorded</h3>
                <p className="text-sm text-[#171A17]/80">
                  Reference <span className="font-mono text-[#102B20]">{sentRef}</span>. Thank you for writing to Flame Tree Stables.
                </p>
                <button
                  type="button"
                  onClick={() => setSentRef(null)}
                  className="text-xs tracking-[0.14em] uppercase underline underline-offset-4 text-[#72523B] cursor-pointer"
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit(onSubmit as never)} className="space-y-5" noValidate>
                {sendError && (
                  <div className="p-3 bg-[#72523B]/10 border border-[#72523B]/30 text-sm">
                    {sendError}
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs tracking-[0.12em] uppercase text-[#102B20] mb-1.5">
                      Full Name *
                    </label>
                    <input
                      {...register('fullName')}
                      className="w-full bg-[#F5F0E6]/40 border border-[#102B20]/20 px-3.5 py-2.5 text-sm focus:border-[#102B20] focus:outline-none"
                    />
                    {errors.fullName && (
                      <p className="text-xs text-[#72523B] mt-1">{errors.fullName.message}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs tracking-[0.12em] uppercase text-[#102B20] mb-1.5">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      {...register('email')}
                      className="w-full bg-[#F5F0E6]/40 border border-[#102B20]/20 px-3.5 py-2.5 text-sm focus:border-[#102B20] focus:outline-none"
                    />
                    {errors.email && (
                      <p className="text-xs text-[#72523B] mt-1">{errors.email.message}</p>
                    )}
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs tracking-[0.12em] uppercase text-[#102B20] mb-1.5">
                      Phone / WhatsApp
                    </label>
                    <input
                      {...register('phone')}
                      className="w-full bg-[#F5F0E6]/40 border border-[#102B20]/20 px-3.5 py-2.5 text-sm focus:border-[#102B20] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs tracking-[0.12em] uppercase text-[#102B20] mb-1.5">
                      Subject *
                    </label>
                    <input
                      {...register('subject')}
                      className="w-full bg-[#F5F0E6]/40 border border-[#102B20]/20 px-3.5 py-2.5 text-sm focus:border-[#102B20] focus:outline-none"
                    />
                    {errors.subject && (
                      <p className="text-xs text-[#72523B] mt-1">{errors.subject.message}</p>
                    )}
                  </div>
                </div>
                <div>
                  <label className="block text-xs tracking-[0.12em] uppercase text-[#102B20] mb-1.5">
                    Message *
                  </label>
                  <textarea
                    rows={5}
                    {...register('message')}
                    className="w-full bg-[#F5F0E6]/40 border border-[#102B20]/20 px-3.5 py-2.5 text-sm focus:border-[#102B20] focus:outline-none resize-none"
                  />
                  {errors.message && (
                    <p className="text-xs text-[#72523B] mt-1">{errors.message.message}</p>
                  )}
                </div>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-8 py-3.5 bg-[#102B20] text-[#F5F0E6] text-xs tracking-[0.14em] uppercase hover:bg-[#091B15] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {isSubmitting ? 'Sending…' : 'Send Enquiry'}
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Interactive Google Maps Embed */}
        <div className="pt-16 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <p className="text-[11px] tracking-[0.18em] uppercase text-[#72523B] mb-1">
                Location Map
              </p>
              <h2 className="font-serif text-3xl text-[#102B20]">Kijabijo Village, Gayaza Road</h2>
            </div>
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${mapsQuery}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs tracking-[0.14em] uppercase text-[#102B20] border-b border-[#C5A46D] pb-1 hover:text-[#72523B]"
            >
              Open Full Map
            </a>
          </div>
          <div className="w-full h-[400px] border border-[#102B20]/15 bg-[#EBE4D5] overflow-hidden">
            <iframe
              title="Flame Tree Stables Map — Kijabijo, Gayaza Road, Uganda"
              src={`https://maps.google.com/maps?q=${mapsQuery}&t=&z=13&ie=UTF8&iwloc=&output=embed`}
              className="w-full h-full border-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>
      </section>
    </div>
  );
}
