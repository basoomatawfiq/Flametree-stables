import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { HorseProfile } from '../types';
import { ASSETS } from '../data/assetManifest';
import { SafeImage } from '../components/SafeImage';

interface HorsesPageProps {
  horses: HorseProfile[];
  onOpenBooking: (activity?: string) => void;
}

const SUITABILITY_FILTERS = [
  { id: 'all', label: 'All Horses' },
  { id: 'beginner', label: 'Beginner' },
  { id: 'intermediate', label: 'Intermediate' },
  { id: 'experienced', label: 'Experienced' },
  { id: 'pony', label: 'Pony' },
  { id: 'pending-confirmation', label: 'Pending Confirmation' },
];

export function HorsesPage({ horses, onOpenBooking }: HorsesPageProps) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return horses.filter((h) => {
      const matchFilter = filter === 'all' || h.suitability === filter;
      const matchQuery =
        !q ||
        h.name.toLowerCase().includes(q) ||
        (h.breed || '').toLowerCase().includes(q) ||
        (h.personality || '').toLowerCase().includes(q);
      return matchFilter && matchQuery;
    });
  }, [horses, search, filter]);

  return (
    <div className="pt-[72px] bg-[#F5F0E6] text-[#171A17] min-h-screen">
      <section className="max-w-[1360px] mx-auto px-6 md:px-10 py-20 md:py-24">
        <p className="text-[11px] tracking-[0.22em] uppercase text-[#72523B] mb-4">Our Horses</p>
        <h1 className="font-serif text-[clamp(2.6rem,5vw,4.2rem)] leading-[1.06] text-[#102B20] max-w-3xl mb-6">
          The Heart of Flame Tree Stables
        </h1>
        <p className="text-[15px] text-[#171A17]/75 leading-[1.8] max-w-2xl mb-12">
          Individual horse profiles, portraits, breeds, and availability are managed directly by
          the stable team through the Admin Portal. We never invent real horse names or attributes.
        </p>

        {/* Search & interactive filter bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-8 border-b border-[#102B20]/15">
          <div className="flex flex-wrap items-center gap-1 bg-[#EBE4D5] p-1">
            {SUITABILITY_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={`px-3.5 py-2 text-xs tracking-[0.06em] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filter === f.id
                    ? 'bg-[#102B20] text-[#F5F0E6]'
                    : 'text-[#102B20]/75 hover:text-[#102B20]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="w-4 h-4 text-[#72523B] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search herd profiles..."
              aria-label="Search horses"
              className="w-full bg-white border border-[#102B20]/20 pl-10 pr-4 py-2 text-sm text-[#171A17] focus:border-[#102B20] focus:outline-none"
            />
          </div>
        </div>

        {/* Directory grid */}
        {filtered.length === 0 ? (
          <div className="py-20 text-center space-y-3">
            <p className="font-serif text-2xl text-[#102B20]">No horse profiles match your filter.</p>
            <button
              type="button"
              onClick={() => {
                setFilter('all');
                setSearch('');
              }}
              className="text-xs tracking-[0.14em] uppercase text-[#72523B] underline underline-offset-4 cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-14 pt-12">
            {filtered.map((horse) => (
              <article key={horse.id} className="flex flex-col border-b border-[#102B20]/12 pb-8">
                <div className="aspect-[3/4] overflow-hidden bg-[#102B20] mb-5">
                  <SafeImage
                    src={horse.imageUrl}
                    alt={horse.name}
                    objectPosition={
                      horse.imageUrl === ASSETS.stablesWoodland
                        ? '88% 60%'
                        : horse.imageUrl === ASSETS.horsePortrait
                        ? 'center 22%'
                        : 'center center'
                    }
                    scaleClass={horse.imageUrl === ASSETS.stablesWoodland ? 'scale-[1.35]' : ''}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2 text-[11px] tracking-[0.08em] uppercase text-[#72523B] mb-2">
                  <span>{horse.suitability.replace(/-/g, ' ')}</span>
                  <span aria-hidden="true">·</span>
                  <span>{horse.availability.replace(/-/g, ' ')}</span>
                </div>
                <h2 className="font-serif text-2xl text-[#102B20] mb-2">{horse.name}</h2>
                {horse.breed && (
                  <p className="text-xs text-[#171A17]/60 mb-3">
                    {horse.breed}
                    {horse.coat ? ` · ${horse.coat}` : ''}
                  </p>
                )}
                <p className="text-sm text-[#171A17]/78 leading-relaxed mb-3 flex-1">
                  {horse.personality}
                </p>
                {horse.facts && (
                  <p className="text-xs text-[#72523B] leading-relaxed mb-5">{horse.facts}</p>
                )}
                <button
                  type="button"
                  onClick={() => onOpenBooking(`Riding Enquiry (Reference: ${horse.name})`)}
                  className="self-start text-xs tracking-[0.14em] uppercase text-[#102B20] border-b border-[#C5A46D] pb-1 hover:text-[#72523B] transition-colors cursor-pointer"
                >
                  Enquire About Riding
                </button>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
