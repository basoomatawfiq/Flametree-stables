import { ArrowRight } from 'lucide-react';
import { ASSETS } from '../data/assetManifest';
import { STORY_TIMELINE } from '../data/defaults';
import { PageRoute } from '../types';
import { SafeImage } from '../components/SafeImage';

interface AboutPageProps {
  onNavigate: (page: PageRoute) => void;
  onOpenBooking: () => void;
}

export function AboutPage({ onNavigate, onOpenBooking }: AboutPageProps) {
  return (
    <div className="pt-[72px] bg-[#F5F0E6] text-[#171A17]">
      <section className="max-w-[1360px] mx-auto px-6 md:px-10 py-20 md:py-28">
        <p className="text-[11px] tracking-[0.22em] uppercase text-[#72523B] mb-4">About Us</p>
        <h1 className="font-serif text-[clamp(2.6rem,5vw,4.4rem)] leading-[1.05] text-[#102B20] max-w-4xl mb-8">
          A Countryside Sanctuary Built Around Respect for the Horse.
        </h1>
        <p className="text-base md:text-lg text-[#171A17]/78 leading-[1.8] max-w-2xl">
          Flame Tree Stables lies in Kijabijo Village off Gayaza Road in Wakiso District, Uganda—a
          woodland setting spanning roughly twenty acres where horsemanship, outdoor learning, and
          calm daily care come together.
        </p>
      </section>

      <section className="max-w-[1360px] mx-auto px-6 md:px-10 pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-8 aspect-[16/10] overflow-hidden bg-[#102B20]">
            <SafeImage
              src={ASSETS.countrysideHack}
              alt="Peaceful countryside trail near Gayaza, Wakiso District"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="lg:col-span-4 aspect-[4/5] lg:aspect-auto overflow-hidden bg-[#102B20]">
            <SafeImage
              src={ASSETS.horsePortrait}
              alt="Bay horse standing calmly in a shaded stable doorway"
              objectPosition="center 22%"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
        <p className="font-serif italic text-xs text-[#72523B] mt-3">
          Note: Photography shown prior to stable archival upload is illustrative placeholder imagery tracked in our asset manifest.
        </p>
      </section>

      <section className="bg-white border-t border-b border-[#102B20]/10 py-20 md:py-28">
        <div className="max-w-[1360px] mx-auto px-6 md:px-10 grid grid-cols-1 lg:grid-cols-12 gap-14">
          <div className="lg:col-span-4 space-y-4">
            <p className="text-[11px] tracking-[0.22em] uppercase text-[#72523B]">Founder & Heritage</p>
            <h2 className="font-serif text-3xl md:text-4xl text-[#102B20] leading-tight">
              Miranda Bowser & the Kijabijo Woodland
            </h2>
          </div>
          <div className="lg:col-span-8 space-y-6 text-[15px] text-[#171A17]/80 leading-[1.82] max-w-[68ch]">
            <p>
              Flame Tree Stables was founded around 2009–2010 by British-born equestrian Miranda
              Bowser after moving to Uganda and recognizing the need for a dedicated rural riding
              destination outside central Kampala.
            </p>
            <p>
              Over the years, the stables have been featured in Ugandan press for nurturing riding
              across age groups, navigating the specialized logistics of horse nutrition, shade, and
              veterinary care in East Africa, and hosting the recurring Equator Event featuring show
              jumping and cross-country competition. Public reporting also notes Bowser’s leadership
              role with the Uganda Equestrian Association.
            </p>
            <p className="text-xs text-[#72523B]">
              Personal statements, quotations, and additional biographical notes are published only
              with direct owner approval via the Admin Portal.
            </p>
          </div>
        </div>
      </section>

      <section className="max-w-[1360px] mx-auto px-6 md:px-10 py-24">
        <p className="text-[11px] tracking-[0.22em] uppercase text-[#72523B] mb-10">
          Philosophy & Approach
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10 border-t border-[#102B20]/15 pt-10">
          <div className="space-y-3">
            <h3 className="font-serif text-2xl text-[#102B20]">01. Equine Wellbeing First</h3>
            <p className="text-sm text-[#171A17]/75 leading-[1.78]">
              Calm handling, appropriate rest periods, attentive forage and veterinary routines, and
              thoughtful pairing of horse and rider guide every session.
            </p>
          </div>
          <div className="space-y-3">
            <h3 className="font-serif text-2xl text-[#102B20]">02. Patient Instruction</h3>
            <p className="text-sm text-[#171A17]/75 leading-[1.78]">
              Progress in the saddle relies on trust, balance, and quiet communication rather than
              rushing riders past their readiness.
            </p>
          </div>
          <div className="space-y-3">
            <h3 className="font-serif text-2xl text-[#102B20]">03. Time Outdoors</h3>
            <p className="text-sm text-[#171A17]/75 leading-[1.78]">
              Away from busy roads and screens, visitors reconnect with nature, animals, and the
              restorative stillness of Wakiso’s woodland lanes.
            </p>
          </div>
        </div>

        <div className="mt-20 divide-y divide-[#102B20]/12 border-t border-b border-[#102B20]/12">
          {STORY_TIMELINE.map((step, i) => (
            <div key={step.period} className="py-7 grid grid-cols-1 md:grid-cols-12 gap-4">
              <span className="md:col-span-3 font-mono text-xs text-[#72523B] tracking-[0.08em]">
                0{i + 1} · {step.period}
              </span>
              <h4 className="md:col-span-3 font-serif text-2xl text-[#102B20]">{step.title}</h4>
              <p className="md:col-span-6 text-sm text-[#171A17]/75 leading-relaxed">{step.text}</p>
            </div>
          ))}
        </div>

        <div className="mt-16 flex flex-wrap gap-4">
          <button
            type="button"
            onClick={onOpenBooking}
            className="px-7 py-3.5 bg-[#102B20] text-[#F5F0E6] text-xs tracking-[0.14em] uppercase hover:bg-[#091B15] transition-colors cursor-pointer"
          >
            Arrange a Visit
          </button>
          <button
            type="button"
            onClick={() => onNavigate('horses')}
            className="px-7 py-3.5 border border-[#102B20]/25 text-[#102B20] text-xs tracking-[0.14em] uppercase inline-flex items-center gap-2 hover:bg-[#EBE4D5] transition-colors cursor-pointer"
          >
            Meet the Horses <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>
    </div>
  );
}
