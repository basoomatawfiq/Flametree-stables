import { Volume2, VolumeX } from 'lucide-react';
import { LogoMark } from './LogoMark';
import { PageRoute, SiteSettings } from '../types';

interface FooterProps {
  onNavigate: (page: PageRoute) => void;
  onOpenBooking: () => void;
  settings: SiteSettings;
  soundEnabled: boolean;
  onToggleSound: () => void;
}

export function Footer({ onNavigate, onOpenBooking, settings, soundEnabled, onToggleSound }: FooterProps) {
  const waDigits = settings.whatsappNumber.replace(/\D/g, '');
  const tagline = settings.theme?.footerTagline || 'Where passion meets the saddle.';

  return (
    <footer className="bg-[#091B15] text-[#F5F0E6] border-t border-[#F5F0E6]/10">
      <div className="max-w-[1360px] mx-auto px-6 md:px-10 py-16 md:py-20">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-12 pb-14 border-b border-[#F5F0E6]/12">
          <div className="md:col-span-5 space-y-5">
            <div className="flex items-center gap-3">
              <LogoMark className="w-7 h-7" strokeColor={settings.theme?.goldColor || '#C5A46D'} />
              <span className="font-serif text-2xl tracking-[0.02em]">Flame Tree Stables</span>
            </div>
            <p className="text-sm text-[#F5F0E6]/70 leading-relaxed max-w-sm">
              {tagline} A peaceful countryside equestrian destination in Kijabijo Village, off
              Gayaza Road, Wakiso District, Uganda.
            </p>
            <button
              type="button"
              onClick={onOpenBooking}
              className="inline-flex items-center px-6 py-2.5 border border-[#C5A46D]/60 text-[#C5A46D] text-xs tracking-[0.14em] uppercase hover:bg-[#C5A46D] hover:text-[#091B15] transition-colors cursor-pointer"
            >
              Book a Ride
            </button>
          </div>

          <div className="md:col-span-3 space-y-3">
            <p className="text-[11px] tracking-[0.18em] uppercase text-[#C5A46D] mb-4">Explore</p>
            <ul className="space-y-2.5 text-sm text-[#F5F0E6]/75">
              {(
                [
                  ['about', 'About Us'],
                  ['horses', 'Our Horses'],
                  ['experiences', 'Riding Experiences'],
                  ['lessons', 'Riding Lessons'],
                  ['events', 'Events & Activities'],
                  ['gallery', 'Gallery'],
                  ['journal', 'Journal'],
                ] as [PageRoute, string][]
              ).map(([id, label]) => (
                <li key={id}>
                  <button
                    type="button"
                    onClick={() => onNavigate(id)}
                    className="hover:text-[#F5F0E6] transition-colors cursor-pointer"
                  >
                    {label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-4 space-y-3">
            <p className="text-[11px] tracking-[0.18em] uppercase text-[#C5A46D] mb-4">Location & Enquiries</p>
            <p className="text-sm text-[#F5F0E6]/80 leading-relaxed">{settings.address}</p>
            <p className="text-sm text-[#F5F0E6]/70 leading-relaxed">{settings.hoursNote}</p>
            <div className="pt-2 space-y-1.5 text-sm text-[#F5F0E6]/80">
              <p>
                <a
                  href={`https://wa.me/${waDigits}?text=${encodeURIComponent('Hello Flame Tree Stables, I would like to enquire about horse riding.')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#C5A46D] underline underline-offset-4 transition-colors"
                >
                  {settings.phone}
                </a>
                {!settings.phoneVerified && (
                  <span className="ml-2 text-xs text-[#F5F0E6]/45">(confirm on enquiry)</span>
                )}
              </p>
              {settings.email && (
                <p>
                  <a href={`mailto:${settings.email}`} className="hover:text-[#C5A46D] transition-colors">
                    {settings.email}
                  </a>
                </p>
              )}
              <div className="flex flex-wrap gap-4 pt-3 text-xs tracking-[0.08em] uppercase text-[#F5F0E6]/60">
                {settings.facebookUrl && (
                  <a href={settings.facebookUrl} target="_blank" rel="noopener noreferrer" className="hover:text-[#C5A46D] transition-colors">
                    Facebook
                  </a>
                )}
                {settings.instagramUrl && (
                  <a href={settings.instagramUrl} target="_blank" rel="noopener noreferrer" className="hover:text-[#C5A46D] transition-colors">
                    Instagram
                  </a>
                )}
                {settings.tiktokUrl && (
                  <a href={settings.tiktokUrl} target="_blank" rel="noopener noreferrer" className="hover:text-[#C5A46D] transition-colors">
                    TikTok
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#F5F0E6]/50">
          <p>© {new Date().getFullYear()} Flame Tree Stables. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-4">
            <button type="button" onClick={() => onNavigate('privacy')} className="hover:text-[#F5F0E6] transition-colors cursor-pointer">
              Privacy Policy
            </button>
            <span aria-hidden="true">·</span>
            <button type="button" onClick={() => onNavigate('terms')} className="hover:text-[#F5F0E6] transition-colors cursor-pointer">
              Terms & Safety Notice
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={onToggleSound}
              aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
              className="inline-flex items-center gap-1.5 hover:text-[#C5A46D] transition-colors cursor-pointer"
            >
              {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              <span>{soundEnabled ? 'Sound On' : 'Muted'}</span>
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
