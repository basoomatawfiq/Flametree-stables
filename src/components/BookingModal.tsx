import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { X, Check, MessageCircle } from 'lucide-react';
import { submitBookingEnquiry } from '../lib/dataService';
import { playHorseNeigh } from '../lib/audio';
import { ExperienceItem, SiteSettings } from '../types';

const bookingSchema = z.object({
  fullName: z.string().trim().min(2, 'Please enter your full name').max(120),
  email: z.string().trim().email('Please enter a valid email address').max(160),
  phone: z.string().trim().min(6, 'Please enter a valid phone or WhatsApp number').max(40),
  activity: z.string().trim().min(2, 'Please select a preferred activity').max(120),
  preferredDate: z.string().trim().min(8, 'Please select a preferred date'),
  preferredTime: z.string().trim().min(2, 'Please choose a preferred time window'),
  participants: z.coerce.number().int().min(1).max(30),
  experienceLevel: z.enum(['first-time', 'beginner', 'intermediate', 'experienced', 'mixed-group']),
  participantAges: z.string().max(120).optional(),
  notes: z.string().max(1200).optional(),
});

type BookingFormValues = z.infer<typeof bookingSchema>;

interface BookingModalProps {
  open: boolean;
  onClose: () => void;
  initialActivity?: string;
  activities: ExperienceItem[];
  settings: SiteSettings;
}

export function BookingModal({ open, onClose, initialActivity, activities, settings }: BookingModalProps) {
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<BookingFormValues>({
    resolver: zodResolver(bookingSchema) as never,
    defaultValues: {
      fullName: '',
      email: '',
      phone: '',
      activity: initialActivity || activities[0]?.title || 'Horse Riding Lessons',
      preferredDate: '',
      preferredTime: 'Morning (08:00 – 11:00)',
      participants: 1,
      experienceLevel: 'beginner',
      participantAges: '',
      notes: '',
    },
  });

  useEffect(() => {
    if (open && initialActivity) {
      setValue('activity', initialActivity);
    }
    if (!open) {
      setSubmitError(null);
    }
  }, [open, initialActivity, setValue]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const onSubmit = async (values: BookingFormValues) => {
    playHorseNeigh();
    setSubmitError(null);
    try {
      const res = await submitBookingEnquiry(values);
      setSubmittedRef(res.reference);
      reset();
    } catch {
      setSubmitError(
        'We could not record your enquiry right now. Please try again or reach out directly via WhatsApp.'
      );
    }
  };

  const selectedActivity = watch('activity');
  const waDigits = settings.whatsappNumber.replace(/\D/g, '');

  const handleClose = () => {
    setSubmittedRef(null);
    setSubmitError(null);
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[70] bg-[#091B15]/80 flex items-center justify-end"
          onClick={handleClose}
          role="dialog"
          aria-modal="true"
          aria-labelledby="booking-modal-title"
        >
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl h-full bg-[#F5F0E6] text-[#171A17] overflow-y-auto px-6 py-8 md:px-10 md:py-10 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4 pb-6 border-b border-[#102B20]/15">
              <div>
                <p className="text-[11px] tracking-[0.18em] uppercase text-[#72523B] mb-1.5">
                  Booking Enquiry
                </p>
                <h2 id="booking-modal-title" className="font-serif text-3xl text-[#102B20]">
                  Plan Your Visit
                </h2>
              </div>
              <button
                type="button"
                onClick={handleClose}
                aria-label="Close booking enquiry form"
                className="p-2 text-[#102B20] hover:opacity-65 transition-opacity cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {submittedRef ? (
              <div className="py-12 space-y-6">
                <div className="w-12 h-12 bg-[#102B20] text-[#C5A46D] flex items-center justify-center">
                  <Check className="w-6 h-6" />
                </div>
                <div className="space-y-2">
                  <h3 className="font-serif text-3xl text-[#102B20]">Enquiry Received</h3>
                  <p className="text-sm text-[#171A17]/80 leading-relaxed">
                    Thank you for contacting Flame Tree Stables. Please note this is an{' '}
                    <strong>enquiry, not a confirmed reservation</strong>. Our team will verify
                    availability and respond to confirm your session details.
                  </p>
                </div>
                <div className="border-t border-b border-[#102B20]/15 py-4 flex items-center justify-between">
                  <span className="text-xs tracking-[0.14em] uppercase text-[#72523B]">
                    Reference Code
                  </span>
                  <span className="font-mono text-sm font-medium text-[#102B20] tabular-nums">
                    {submittedRef}
                  </span>
                </div>
                <div className="flex flex-wrap gap-3 pt-2">
                  <a
                    href={`https://wa.me/${waDigits}?text=${encodeURIComponent(
                      `Hello Flame Tree Stables, I just submitted booking enquiry ${submittedRef} for ${selectedActivity}.`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-3 bg-[#102B20] text-[#F5F0E6] text-xs tracking-[0.12em] uppercase hover:bg-[#091B15] transition-colors"
                  >
                    <MessageCircle className="w-4 h-4 text-[#C5A46D]" />
                    Follow Up on WhatsApp
                  </a>
                  <button
                    type="button"
                    onClick={handleClose}
                    className="px-5 py-3 border border-[#102B20]/25 text-[#102B20] text-xs tracking-[0.12em] uppercase hover:bg-[#EBE4D5] transition-colors cursor-pointer"
                  >
                    Close Window
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit(onSubmit as never)} className="pt-6 space-y-5" noValidate>
                <p className="text-xs text-[#72523B] leading-relaxed">
                  Submit your preferred date and activity below. Submitting an enquiry does not
                  guarantee availability until confirmed directly by our stable team.
                </p>

                {submitError && (
                  <div className="p-3.5 bg-[#72523B]/10 border border-[#72523B]/30 text-sm text-[#171A17]">
                    {submitError}
                  </div>
                )}

                <div>
                  <label className="block text-xs tracking-[0.12em] uppercase text-[#102B20] mb-1.5">
                    Full Name *
                  </label>
                  <input
                    {...register('fullName')}
                    className="w-full bg-white border border-[#102B20]/20 px-3.5 py-2.5 text-sm text-[#171A17] focus:border-[#102B20] focus:outline-none"
                    placeholder="Your full name"
                  />
                  {errors.fullName && (
                    <p className="text-xs text-[#72523B] mt-1">{errors.fullName.message}</p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs tracking-[0.12em] uppercase text-[#102B20] mb-1.5">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      {...register('email')}
                      className="w-full bg-white border border-[#102B20]/20 px-3.5 py-2.5 text-sm text-[#171A17] focus:border-[#102B20] focus:outline-none"
                      placeholder="name@example.com"
                    />
                    {errors.email && (
                      <p className="text-xs text-[#72523B] mt-1">{errors.email.message}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs tracking-[0.12em] uppercase text-[#102B20] mb-1.5">
                      Phone / WhatsApp *
                    </label>
                    <input
                      {...register('phone')}
                      className="w-full bg-white border border-[#102B20]/20 px-3.5 py-2.5 text-sm text-[#171A17] focus:border-[#102B20] focus:outline-none"
                      placeholder="+256 ..."
                    />
                    {errors.phone && (
                      <p className="text-xs text-[#72523B] mt-1">{errors.phone.message}</p>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-xs tracking-[0.12em] uppercase text-[#102B20] mb-1.5">
                    Preferred Activity *
                  </label>
                  <select
                    {...register('activity')}
                    className="w-full bg-white border border-[#102B20]/20 px-3.5 py-2.5 text-sm text-[#171A17] focus:border-[#102B20] focus:outline-none"
                  >
                    {activities.map((a) => (
                      <option key={a.id} value={a.title}>
                        {a.title}
                      </option>
                    ))}
                    <option value="Private Group / Event Enquiry">Private Group / Event Enquiry</option>
                    <option value="General Stable Visit">General Stable Visit</option>
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs tracking-[0.12em] uppercase text-[#102B20] mb-1.5">
                      Preferred Date *
                    </label>
                    <input
                      type="date"
                      {...register('preferredDate')}
                      className="w-full bg-white border border-[#102B20]/20 px-3.5 py-2.5 text-sm text-[#171A17] focus:border-[#102B20] focus:outline-none"
                    />
                    {errors.preferredDate && (
                      <p className="text-xs text-[#72523B] mt-1">{errors.preferredDate.message}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs tracking-[0.12em] uppercase text-[#102B20] mb-1.5">
                      Preferred Time *
                    </label>
                    <select
                      {...register('preferredTime')}
                      className="w-full bg-white border border-[#102B20]/20 px-3.5 py-2.5 text-sm text-[#171A17] focus:border-[#102B20] focus:outline-none"
                    >
                      <option>Morning (08:00 – 11:00)</option>
                      <option>Midday (11:00 – 14:00)</option>
                      <option>Afternoon (14:00 – 17:00)</option>
                      <option>Flexible</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs tracking-[0.12em] uppercase text-[#102B20] mb-1.5">
                      Participants *
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={30}
                      {...register('participants')}
                      className="w-full bg-white border border-[#102B20]/20 px-3.5 py-2.5 text-sm text-[#171A17] tabular-nums focus:border-[#102B20] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs tracking-[0.12em] uppercase text-[#102B20] mb-1.5">
                      Riding Experience *
                    </label>
                    <select
                      {...register('experienceLevel')}
                      className="w-full bg-white border border-[#102B20]/20 px-3.5 py-2.5 text-sm text-[#171A17] focus:border-[#102B20] focus:outline-none"
                    >
                      <option value="first-time">First-time rider</option>
                      <option value="beginner">Beginner</option>
                      <option value="intermediate">Intermediate</option>
                      <option value="experienced">Experienced</option>
                      <option value="mixed-group">Mixed group</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs tracking-[0.12em] uppercase text-[#102B20] mb-1.5">
                    Participant Ages (if children included)
                  </label>
                  <input
                    {...register('participantAges')}
                    className="w-full bg-white border border-[#102B20]/20 px-3.5 py-2.5 text-sm text-[#171A17] focus:border-[#102B20] focus:outline-none"
                    placeholder="e.g., Adults only, or ages 8 and 11"
                  />
                </div>

                <div>
                  <label className="block text-xs tracking-[0.12em] uppercase text-[#102B20] mb-1.5">
                    Additional Notes
                  </label>
                  <textarea
                    rows={3}
                    {...register('notes')}
                    className="w-full bg-white border border-[#102B20]/20 px-3.5 py-2.5 text-sm text-[#171A17] focus:border-[#102B20] focus:outline-none resize-none"
                    placeholder="Questions about lessons, group visits, or requirements..."
                  />
                </div>

                <div className="pt-2 flex flex-col sm:flex-row gap-3">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex-1 py-3.5 bg-[#102B20] text-[#F5F0E6] text-xs tracking-[0.14em] uppercase font-medium hover:bg-[#091B15] disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    {isSubmitting ? 'Submitting Enquiry…' : 'Submit Booking Enquiry'}
                  </button>
                  <a
                    href={`https://wa.me/${waDigits}?text=${encodeURIComponent(
                      `Hello Flame Tree Stables, I would like to enquire about ${selectedActivity}.`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-5 py-3.5 border border-[#102B20]/25 text-[#102B20] text-xs tracking-[0.12em] uppercase inline-flex items-center justify-center gap-2 hover:bg-[#EBE4D5] transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    WhatsApp
                  </a>
                </div>
              </form>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
