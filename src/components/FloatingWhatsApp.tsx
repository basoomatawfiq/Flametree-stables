import { MessageCircle } from 'lucide-react';
import { SiteSettings } from '../types';

interface FloatingWhatsAppProps {
  settings: SiteSettings;
}

export function FloatingWhatsApp({ settings }: FloatingWhatsAppProps) {
  const digits = settings.whatsappNumber.replace(/\D/g, '');
  if (!digits) return null;

  const href = `https://wa.me/${digits}?text=${encodeURIComponent(
    'Hello Flame Tree Stables, I would like to enquire about riding sessions and availability.'
  )}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Message Flame Tree Stables on WhatsApp"
      className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2.5 bg-[#102B20] text-[#F5F0E6] border border-[#C5A46D]/50 px-4 py-2.5 shadow-lg hover:bg-[#091B15] transition-colors group"
    >
      <MessageCircle className="w-4 h-4 text-[#C5A46D] shrink-0" />
      <span className="text-xs tracking-[0.1em] uppercase whitespace-nowrap hidden sm:inline">
        WhatsApp
      </span>
    </a>
  );
}
