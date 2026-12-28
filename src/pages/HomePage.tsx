import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight, ArrowDown } from 'lucide-react';
import { ExperienceItem, HorseProfile, PageRoute, SiteSettings, TestimonialItem } from '../types';
import { ASSETS } from '../data/assetManifest';
import { STORY_TIMELINE } from '../data/defaults';
import { SafeImage } from '../components/SafeImage';
import { WoodlandAtmosphere } from '../components/WoodlandAtmosphere';

gsap.registerPlugin(ScrollTrigger);

interface HomePageProps {
  settings: SiteSettings;
  experiences: ExperienceItem[];
  horses: HorseProfile[];
  testimonials: TestimonialItem[];
  onNavigate: (page: PageRoute) => void;
  onOpenBooking: (activity?: string) => void;
}

export function HomePage({
  settings,
  experiences,
  horses,
  testimonials,
  onNavigate,
  onOpenBooking,
}: HomePageProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const heroImgRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !containerRef.current) return;

    const ctx = gsap.context(() => {
      if (heroImgRef.current) {
        gsap.to(heroImgRef.current, {
          yPercent: 12,
          scale: 1.08,
          ease: 'none',
          scrollTrigger: {
            trigger: '#hero-section',
            start: 'top top',
            end: 'bottom top',
            scrub: true,
          },
        });
      }

      gsap.utils.toArray<HTMLElement>('.parallax-frame').forEach((el) => {
        gsap.fromTo(
          el,
          { yPercent: -6 },
          {
            yPercent: 6,
            ease: 'none',
            scrollTrigger: {
              trigger: el,
              start: 'top bottom',
              end: 'bottom top',
              scrub: true,
            },
          }
        );
      });

      gsap.utils.toArray<HTMLElement>('.reveal-section').forEach((el) => {
        gsap.fromTo(
          el,
          { y: 28, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.85,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: el,
              start: 'top 86%',
              once: true,
            },
          }
        );
      });
    }, containerRef);

    return () => ctx.revert();
  }, []);

  const featuredExperiences = experiences.slice(0, 6);
  const featuredHorses = horses.slice(0, 3);

  const getCropClass = (url?: string) => {
    if (url === ASSETS.stablesWoodland) return 'scale-[1.35] group-hover:scale-[1.42]';
    if (url === ASSETS.showjumping) return 'scale-[1.38] group-hover:scale-[1.44]';
    return 'group-hover:scale-[1.04]';
  };

  return (
    <div ref={containerRef} className="bg-[#F5F0E6] text-[#171A17]">
      {/* A. Full-Screen Cinematic Hero */}
      <section
        id="hero-section"
        className="relative min-h-[100svh] w-full flex flex-col justify-end overflow-hidden bg-[#091B15]"
      >
        <div ref={heroImgRef} className="absolute inset-0 will-change-transform">
          <SafeImage
            src={ASSETS.heroTrail}
            alt="Bay horse and rider walking calmly along a red-earth woodland trail beneath flowering flame trees in Uganda"
            loading="eager"
            className="w-full h-full object-cover"
            objectPosition="48% 42%"
          />
        </div>

        {/* Measured forest-green contrast scrim */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#091B15] via-[#102B20]/45 to-[#091B15]/38"
          style={{ opacity: settings.theme?.heroOverlayOpacity ?? 0.72 }}
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#091B15]/68 via-transparent to-transparent"
        />

        {/* Subtle Three.js woodland dust atmosphere */}
        <WoodlandAtmosphere className="absolute inset-0 opacity-70" density={60} />

        <div className="relative z-10 max-w-[1360px] w-full mx-auto px-6 md:px-10 pt-36 pb-16 md:pb-24">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-3xl"
          >
            <p className="text-[11px] md:text-xs tracking-[0.24em] uppercase text-[#C5A46D] mb-5">
              Kijabijo · Gayaza Road · Wakiso District, Uganda
            </p>
            <h1 className="font-serif font-normal text-[#F5F0E6] text-[clamp(2.85rem,6vw,5.25rem)] leading-[1.02] tracking-[-0.01em] mb-6">
              {settings.heroHeadline}
            </h1>
            <p className="text-[15px] md:text-[17px] text-[#F5F0E6]/82 leading-relaxed max-w-xl mb-10">
              {settings.heroSubheadline}
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onNavigate('experiences')}
                className="px-7 py-3.5 bg-[#C5A46D] text-[#091B15] text-xs tracking-[0.14em] uppercase font-semibold hover:bg-[#d6b885] transition-colors cursor-pointer whitespace-nowrap"
              >
                Explore Our Experiences
              </button>
              <button
                type="button"
                onClick={() => onOpenBooking()}
                className="px-7 py-3.5 border border-[#F5F0E6]/45 text-[#F5F0E6] text-xs tracking-[0.14em] uppercase hover:border-[#C5A46D] hover:text-[#C5A46D] transition-colors cursor-pointer whitespace-nowrap"
              >
                Book Your Ride
              </button>
            </div>
          </motion.div>

          <div className="mt-14 md:mt-20 flex items-center justify-between text-[#F5F0E6]/60 border-t border-[#F5F0E6]/12 pt-5">
            <span className="text-xs tracking-[0.1em]">
              Woodland riding, instruction, and countryside heritage near Kampala
            </span>
            <a
              href="#introduction"
              aria-label="Scroll to introduction"
              className="hidden sm:inline-flex items-center gap-2 text-xs tracking-[0.14em] uppercase hover:text-[#C5A46D] transition-colors"
            >
              <span>Scroll</span>
              <ArrowDown className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </section>

      {/* C. Editorial Brand Introduction */}
      <section
        id="introduction"
        className="relative py-24 md:py-32 px-6 md:px-10 max-w-[1360px] mx-auto editorial-grain"
      >
        <div className="reveal-section grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-center space-y-6">
            <p className="text-[11px] tracking-[0.22em] uppercase text-[#72523B]">
              01. The Destination
            </p>
            <h2 className="font-serif text-[clamp(2.2rem,3.8vw,3.4rem)] leading-[1.08] text-[#102B20]">
              More Than a Place to Ride.
            </h2>
            <p className="text-[15px] text-[#171A17]/80 leading-[1.78] max-w-[60ch]">
              Set amidst roughly twenty acres of mature woodland in Kijabijo Village off Gayaza
              Road, Flame Tree Stables offers an unhurried step away from Kampala. Here, time is
              measured by steady hooves on red earth, patient instruction in the arena, and quiet
              mornings beside horses beneath flowering flame trees.
            </p>
            <p className="text-[15px] text-[#171A17]/75 leading-[1.78] max-w-[60ch]">
              Whether stepping into a stirrup for the first time or returning to deepen your seat,
              visits are arranged with care for both rider comfort and horse wellbeing.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => onNavigate('about')}
                className="inline-flex items-center gap-2 text-xs tracking-[0.15em] uppercase text-[#102B20] font-medium border-b border-[#C5A46D] pb-1.5 hover:text-[#72523B] transition-colors cursor-pointer"
              >
                <span>Read Our Story</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 grid grid-cols-12 gap-4 items-stretch">
            <div className="col-span-8 overflow-hidden bg-[#102B20] min-h-[340px] md:min-h-[460px]">
              <div className="parallax-frame w-full h-full">
                <SafeImage
                  src={ASSETS.countrysideHack}
                  alt="Riders along a quiet Ugandan countryside red-earth track"
                  className="w-full h-full object-cover scale-[1.08]"
                />
              </div>
            </div>
            <div className="col-span-4 overflow-hidden bg-[#102B20] min-h-[260px] mt-10">
              <SafeImage
                src={ASSETS.horsePortrait}
                alt="Warm bay horse looking calmly from a wooden stable doorway"
                className="w-full h-full object-cover"
                objectPosition="center 22%"
              />
            </div>
          </div>
        </div>
      </section>

      {/* D. Experiences Showcase */}
      <section className="py-20 md:py-28 bg-white border-t border-b border-[#102B20]/10">
        <div className="max-w-[1360px] mx-auto px-6 md:px-10">
          <div className="reveal-section flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14 pb-6 border-b border-[#102B20]/10">
            <div className="max-w-2xl">
              <p className="text-[11px] tracking-[0.22em] uppercase text-[#72523B] mb-3">
                02. Riding & Programs
              </p>
              <h2 className="font-serif text-[clamp(2.2rem,3.6vw,3.2rem)] leading-[1.08] text-[#102B20]">
                Experiences Shaped by Horsemanship
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('experiences')}
              className="inline-flex items-center gap-2 text-xs tracking-[0.14em] uppercase text-[#102B20] hover:text-[#72523B] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>View All {experiences.length} Experiences</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12">
            {featuredExperiences.map((exp, idx) => (
              <article
                key={exp.id}
                className="reveal-section group flex flex-col h-full cursor-pointer"
                onClick={() => onOpenBooking(exp.title)}
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-[#102B20] mb-5">
                  <SafeImage
                    src={exp.imageUrl}
                    alt={exp.title}
                    objectPosition={exp.imagePosition || 'center center'}
                    scaleClass={getCropClass(exp.imageUrl)}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex items-center gap-2 text-[11px] tracking-[0.1em] uppercase text-[#72523B] mb-2">
                  <span className="font-mono tabular-nums">0{idx + 1}</span>
                  <span aria-hidden="true">·</span>
                  <span>{exp.category || 'Equestrian'}</span>
                  <span aria-hidden="true">·</span>
                  <span>Confirm on enquiry</span>
                </div>
                <h3 className="font-serif text-2xl text-[#102B20] mb-2.5 group-hover:text-[#72523B] transition-colors">
                  {exp.title}
                </h3>
                <p className="text-sm text-[#171A17]/72 leading-relaxed mb-4 flex-1">
                  {exp.summary}
                </p>
                <div className="pt-3 border-t border-[#102B20]/10 flex items-center justify-between text-xs text-[#102B20]">
                  <span className="text-[#171A17]/60">{exp.audience}</span>
                  <span className="tracking-[0.12em] uppercase font-medium inline-flex items-center gap-1.5 group-hover:translate-x-1 transition-transform">
                    Enquire <ArrowRight className="w-3 h-3 text-[#C5A46D]" />
                  </span>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* E. The Flame Tree Story (Dark Editorial Contrast Band) */}
      <section className="relative bg-[#102B20] text-[#F5F0E6] py-24 md:py-32 overflow-hidden">
        <div className="max-w-[1360px] mx-auto px-6 md:px-10">
          <div className="reveal-section grid grid-cols-1 lg:grid-cols-12 gap-14 items-start">
            <div className="lg:col-span-5 lg:sticky lg:top-28 space-y-6">
              <p className="text-[11px] tracking-[0.22em] uppercase text-[#C5A46D]">
                03. Heritage & Story
              </p>
              <h2 className="font-serif text-[clamp(2.2rem,3.6vw,3.3rem)] leading-[1.08] text-[#F5F0E6]">
                Rooted in Ugandan Woodland Since Around 2009
              </h2>
              <p className="text-[15px] text-[#F5F0E6]/78 leading-[1.78]">
                Established by British-born horsewoman Miranda Bowser in Kijabijo Village near
                Gayaza, Flame Tree Stables grew from a long-standing dedication to sharing horse
                riding and thoughtful equine care in Uganda.
              </p>
              <div className="aspect-[4/3] overflow-hidden bg-[#091B15] mt-4">
                <SafeImage
                  src={ASSETS.stablesWoodland}
                  alt="Horses standing inside a timber paddock beside woodland trees in Uganda"
                  objectPosition="88% 60%"
                  scaleClass="scale-[1.35]"
                  className="w-full h-full object-cover"
                />
              </div>
              <p className="font-serif italic text-xs text-[#F5F0E6]/55">
                Morning turnout beneath mature woodland trees in Wakiso District.
              </p>
            </div>

            <div className="lg:col-span-7 divide-y divide-[#F5F0E6]/14 border-t border-b border-[#F5F0E6]/14">
              {STORY_TIMELINE.map((chapter, i) => (
                <div key={chapter.period} className="py-8 md:py-10 grid grid-cols-1 sm:grid-cols-12 gap-4">
                  <div className="sm:col-span-4">
                    <span className="font-mono text-xs text-[#C5A46D] tracking-[0.08em]">
                      0{i + 1} · {chapter.period}
                    </span>
                  </div>
                  <div className="sm:col-span-8 space-y-2.5">
                    <h3 className="font-serif text-2xl md:text-[28px] text-[#F5F0E6] leading-snug">
                      {chapter.title}
                    </h3>
                    <p className="text-sm text-[#F5F0E6]/75 leading-[1.75]">
                      {chapter.text}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* F. Meet the Horses */}
      <section className="py-24 md:py-32 max-w-[1360px] mx-auto px-6 md:px-10">
        <div className="reveal-section flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
          <div className="max-w-2xl">
            <p className="text-[11px] tracking-[0.22em] uppercase text-[#72523B] mb-3">
              04. The Herd
            </p>
            <h2 className="font-serif text-[clamp(2.2rem,3.6vw,3.2rem)] leading-[1.08] text-[#102B20]">
              Meet the Horses
            </h2>
            <p className="text-sm text-[#171A17]/70 mt-3 max-w-xl leading-relaxed">
              Our horses are thoughtfully matched to each rider’s experience, confidence, and
              session goals, with equine wellbeing guiding every day at the stables.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('horses')}
            className="inline-flex items-center gap-2 text-xs tracking-[0.14em] uppercase text-[#102B20] border-b border-[#C5A46D] pb-1 hover:text-[#72523B] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>Open Horse Directory</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {featuredHorses.map((horse) => (
            <article
              key={horse.id}
              onClick={() => onNavigate('horses')}
              className="reveal-section group cursor-pointer flex flex-col"
            >
              <div className="aspect-[3/4] overflow-hidden bg-[#102B20] mb-5">
                <SafeImage
                  src={horse.imageUrl}
                  alt={horse.name}
                  objectPosition={horse.imageUrl === ASSETS.horsePortrait ? 'center 22%' : 'center center'}
                  scaleClass="group-hover:scale-[1.03]"
                  className="w-full h-full object-cover"
                />
              </div>
              <p className="text-[11px] tracking-[0.1em] uppercase text-[#72523B] mb-1.5">
                {horse.suitability.replace(/-/g, ' ')}
              </p>
              <h3 className="font-serif text-2xl text-[#102B20] mb-2">{horse.name}</h3>
              <p className="text-sm text-[#171A17]/72 leading-relaxed">{horse.personality}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Visitor reflections */}
      {testimonials.length > 0 && (
        <section className="py-20 bg-[#EBE4D5]/60 border-t border-b border-[#102B20]/10">
          <div className="max-w-[1160px] mx-auto px-6 md:px-10">
            <p className="text-[11px] tracking-[0.22em] uppercase text-[#72523B] mb-10 text-center">
              Visitor Reflections
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
              {testimonials.slice(0, 4).map((t) => (
                <blockquote key={t.id} className="space-y-4 border-t border-[#102B20]/15 pt-6">
                  <p className="font-serif italic text-2xl leading-relaxed text-[#102B20]">
                    “{t.quote}”
                  </p>
                  <footer className="text-xs tracking-[0.08em] uppercase text-[#72523B]">
                    {t.author}
                    {t.role ? ` · ${t.role}` : ''}
                  </footer>
                </blockquote>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* G. Location & Countryside */}
      <section className="relative bg-[#EBE4D5] border-t border-[#102B20]/10 py-24 md:py-32 overflow-hidden">
        <div className="max-w-[1360px] mx-auto px-6 md:px-10 grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
          <div className="lg:col-span-7 overflow-hidden bg-[#102B20] min-h-[340px]">
            <div className="parallax-frame w-full h-full">
              <SafeImage
                src={ASSETS.ridingLesson}
                alt="Outdoor riding arena surrounded by mature Ugandan trees near Gayaza"
                objectPosition="center 35%"
                className="w-full h-full object-cover scale-[1.06]"
              />
            </div>
          </div>
          <div className="lg:col-span-5 flex flex-col justify-center space-y-6">
            <p className="text-[11px] tracking-[0.22em] uppercase text-[#72523B]">
              05. Setting & Access
            </p>
            <h2 className="font-serif text-[clamp(2rem,3.4vw,3rem)] leading-[1.1] text-[#102B20]">
              A Quiet Countryside Retreat Off Gayaza Road
            </h2>
            <p className="text-[15px] text-[#171A17]/80 leading-[1.78]">
              Situated in Kijabijo Village, Wakiso District, Flame Tree Stables trades city noise
              for shaded lanes, timber paddocks, and open skies. Directions and preferred visit
              times are shared upon enquiry so each arrival receives calm attention.
            </p>
            <div className="pt-2 space-y-2 text-sm text-[#171A17]/75 border-t border-[#102B20]/15">
              <p className="pt-3">{settings.address}</p>
              <p className="text-xs text-[#72523B]">{settings.hoursNote}</p>
            </div>
            <div className="pt-2 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onNavigate('contact')}
                className="px-6 py-3 bg-[#102B20] text-[#F5F0E6] text-xs tracking-[0.14em] uppercase hover:bg-[#091B15] transition-colors cursor-pointer"
              >
                Directions & Contact
              </button>
              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
                  settings.theme?.mapQuery || 'Flame Tree Stables, Kijabijo, Gayaza, Uganda'
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-6 py-3 border border-[#102B20]/30 text-[#102B20] text-xs tracking-[0.14em] uppercase hover:bg-[#102B20]/5 transition-colors inline-flex items-center gap-2"
              >
                Open Google Maps <ArrowRight className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>

        {/* Interactive Google Map directing visitors to Flame Tree Stables */}
        <div className="max-w-[1360px] mx-auto px-6 md:px-10 mt-14">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-4">
            <p className="text-[11px] tracking-[0.2em] uppercase text-[#72523B]">
              Find Us — Kijabijo Village, Off Gayaza Road
            </p>
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                settings.theme?.mapQuery || 'Flame Tree Stables, Kijabijo, Gayaza, Uganda'
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs tracking-[0.12em] uppercase text-[#102B20] underline underline-offset-4 hover:text-[#72523B]"
            >
              View Larger Map
            </a>
          </div>
          <div className="w-full h-[360px] md:h-[400px] border border-[#102B20]/15 bg-[#F5F0E6] overflow-hidden">
            <iframe
              title="Flame Tree Stables Location — Kijabijo, Gayaza Road, Wakiso District, Uganda"
              src={`https://maps.google.com/maps?q=${encodeURIComponent(
                settings.theme?.mapQuery || 'Flame Tree Stables, Kijabijo, Gayaza, Uganda'
              )}&t=&z=13&ie=UTF8&iwloc=&output=embed`}
              className="w-full h-full border-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>
      </section>

      {/* H. Final Booking CTA */}
      <section className="relative bg-[#091B15] text-[#F5F0E6] py-28 md:py-36 overflow-hidden">
        <WoodlandAtmosphere className="absolute inset-0 opacity-60" density={45} />
        <div className="relative z-10 max-w-3xl mx-auto px-6 text-center space-y-7">
          <p className="text-[11px] tracking-[0.24em] uppercase text-[#C5A46D]">
            Begin Your Visit
          </p>
          <h2 className="font-serif text-[clamp(2.4rem,4.6vw,4rem)] leading-[1.06] text-[#F5F0E6]">
            Your Next Great Experience Starts Here.
          </h2>
          <p className="text-[15px] md:text-base text-[#F5F0E6]/75 leading-relaxed max-w-xl mx-auto">
            Step away from the ordinary and discover the horses, woodland trails, and quiet rhythm
            of Flame Tree Stables.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4 pt-3">
            <button
              type="button"
              onClick={() => onOpenBooking()}
              className="px-8 py-4 bg-[#C5A46D] text-[#091B15] text-xs tracking-[0.14em] uppercase font-semibold hover:bg-[#d6b885] transition-colors cursor-pointer"
            >
              Book Your Ride
            </button>
            <button
              type="button"
              onClick={() => onNavigate('contact')}
              className="px-8 py-4 border border-[#F5F0E6]/35 text-[#F5F0E6] text-xs tracking-[0.14em] uppercase hover:border-[#C5A46D] hover:text-[#C5A46D] transition-colors cursor-pointer"
            >
              Contact Our Team
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
