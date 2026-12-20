import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { ExperienceItem } from '../types';
import { ASSETS } from '../data/assetManifest';
import { SafeImage } from '../components/SafeImage';

interface ExperiencesPageProps {
  experiences: ExperienceItem[];
  onOpenBooking: (activity?: string) => void;
}

export function ExperiencesPage({ experiences, onOpenBooking }: ExperiencesPageProps) {
  const [selectedId, setSelectedId] = useState<string>(experiences[0]?.id || '');
  const selected = experiences.find((e) => e.id === selectedId) || experiences[0];

  const cropFor = (url?: string) => {
    if (url === ASSETS.stablesWoodland) return 'scale-[1.35]';
    if (url === ASSETS.showjumping) return 'scale-[1.38]';
    return '';
  };

  return (
    <div className="pt-[72px] bg-[#F5F0E6] text-[#171A17] min-h-screen">
      <section className="max-w-[1360px] mx-auto px-6 md:px-10 py-20 md:py-24">
        <p className="text-[11px] tracking-[0.22em] uppercase text-[#72523B] mb-4">
          Riding Experiences
        </p>
        <h1 className="font-serif text-[clamp(2.6rem,5vw,4.2rem)] leading-[1.06] text-[#102B20] max-w-3xl mb-6">
          Time in the Saddle, Tailored to Your Pace
        </h1>
        <p className="text-[15px] text-[#171A17]/75 leading-[1.8] max-w-2xl mb-14">
          Every activity below is subject to current stable confirmation, weather conditions, and
          rider suitability. Select an experience to review preparation notes and safety guidance.
        </p>

        {/* Master-detail editorial showcase */}
        {selected && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 pb-20 border-b border-[#102B20]/15 items-stretch">
            <div className="lg:col-span-4 divide-y divide-[#102B20]/12 border-t border-b border-[#102B20]/12">
              {experiences.map((item, i) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  className={`w-full text-left py-4 px-2 flex items-baseline justify-between gap-4 transition-colors cursor-pointer ${
                    selected.id === item.id
                      ? 'bg-[#102B20] text-[#F5F0E6] px-4'
                      : 'text-[#102B20] hover:bg-[#EBE4D5]/70'
                  }`}
                >
                  <span className="flex items-baseline gap-3">
                    <span className={`font-mono text-xs tabular-nums ${selected.id === item.id ? 'text-[#C5A46D]' : 'text-[#72523B]'}`}>
                      0{i + 1}
                    </span>
                    <span className="font-serif text-xl">{item.title}</span>
                  </span>
                  <ArrowRight className={`w-3.5 h-3.5 shrink-0 ${selected.id === item.id ? 'text-[#C5A46D]' : 'opacity-40'}`} />
                </button>
              ))}
            </div>

            <div className="lg:col-span-8 flex flex-col justify-between bg-white border border-[#102B20]/10">
              <div className="aspect-[16/9] overflow-hidden bg-[#102B20]">
                <SafeImage
                  src={selected.imageUrl}
                  alt={selected.title}
                  objectPosition={selected.imagePosition || 'center center'}
                  scaleClass={cropFor(selected.imageUrl)}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-8 md:p-10 space-y-6">
                <div className="flex flex-wrap items-center gap-2 text-[11px] tracking-[0.12em] uppercase text-[#72523B]">
                  <span>{selected.category || 'Experience'}</span>
                  <span aria-hidden="true">·</span>
                  <span>{selected.audience}</span>
                  <span aria-hidden="true">·</span>
                  <span>{selected.availabilityStatus.replace(/-/g, ' ')}</span>
                </div>
                <h2 className="font-serif text-3xl md:text-4xl text-[#102B20]">{selected.title}</h2>
                <p className="text-[15px] text-[#171A17]/80 leading-[1.8]">
                  {selected.description || selected.summary}
                </p>

                <dl className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-6 border-t border-[#102B20]/10 text-sm">
                  <div>
                    <dt className="text-[11px] tracking-[0.14em] uppercase text-[#72523B] mb-1.5">
                      Session Timing
                    </dt>
                    <dd className="text-[#171A17]/80">{selected.durationNote || 'Confirmed upon enquiry'}</dd>
                  </div>
                  <div>
                    <dt className="text-[11px] tracking-[0.14em] uppercase text-[#72523B] mb-1.5">
                      Preparation & Requirements
                    </dt>
                    <dd className="text-[#171A17]/80">{selected.requirements || 'Confirm attire and age guidance prior to arrival.'}</dd>
                  </div>
                  <div className="md:col-span-2">
                    <dt className="text-[11px] tracking-[0.14em] uppercase text-[#72523B] mb-1.5">
                      Safety Information
                    </dt>
                    <dd className="text-[#171A17]/75 leading-relaxed">
                      {selected.safetyNote || 'Horse riding carries inherent risks. All sessions require instructor guidance and prior safety briefing.'}
                    </dd>
                  </div>
                </dl>

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => onOpenBooking(selected.title)}
                    className="px-7 py-3.5 bg-[#102B20] text-[#F5F0E6] text-xs tracking-[0.14em] uppercase hover:bg-[#091B15] transition-colors cursor-pointer"
                  >
                    Enquire About {selected.title}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
