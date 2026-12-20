import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';
import { GalleryItem } from '../types';
import { ASSETS } from '../data/assetManifest';
import { SafeImage } from '../components/SafeImage';

interface GalleryPageProps {
  items: GalleryItem[];
}

const CATEGORIES = [
  { id: 'all', label: 'All' },
  { id: 'countryside', label: 'Countryside' },
  { id: 'horses', label: 'Horses' },
  { id: 'riding', label: 'Riding' },
  { id: 'stables', label: 'Stables' },
  { id: 'events', label: 'Events' },
];

export function GalleryPage({ items }: GalleryPageProps) {
  const [category, setCategory] = useState('all');
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const filtered = useMemo(
    () => items.filter((g) => category === 'all' || g.category === category),
    [items, category]
  );

  useEffect(() => {
    if (activeIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveIndex(null);
      if (e.key === 'ArrowRight') setActiveIndex((i) => (i === null ? null : (i + 1) % filtered.length));
      if (e.key === 'ArrowLeft')
        setActiveIndex((i) => (i === null ? null : (i - 1 + filtered.length) % filtered.length));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeIndex, filtered.length]);

  const cropFor = (url: string) => {
    if (url === ASSETS.stablesWoodland) return 'scale-[1.35] group-hover:scale-[1.4]';
    if (url === ASSETS.showjumping) return 'scale-[1.38] group-hover:scale-[1.44]';
    return 'group-hover:scale-[1.03]';
  };

  const activeItem = activeIndex !== null ? filtered[activeIndex] : null;

  return (
    <div className="pt-[72px] bg-[#F5F0E6] text-[#171A17] min-h-screen">
      <section className="max-w-[1360px] mx-auto px-6 md:px-10 py-20 md:py-24">
        <p className="text-[11px] tracking-[0.22em] uppercase text-[#72523B] mb-4">Gallery</p>
        <h1 className="font-serif text-[clamp(2.6rem,5vw,4.2rem)] leading-[1.06] text-[#102B20] max-w-3xl mb-5">
          Life Around the Woodland & Paddocks
        </h1>
        <p className="text-sm text-[#171A17]/70 max-w-2xl leading-relaxed mb-10">
          Entries marked “illustrative placeholder” are temporary visual stand-ins awaiting genuine
          Flame Tree Stables photographs uploaded through the Admin Portal.
        </p>

        <div className="flex flex-wrap items-center gap-1 bg-[#EBE4D5] p-1 w-fit mb-12">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => {
                setCategory(c.id);
                setActiveIndex(null);
              }}
              className={`px-4 py-2 text-xs tracking-[0.08em] uppercase transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                category === c.id ? 'bg-[#102B20] text-[#F5F0E6]' : 'text-[#102B20]/75 hover:text-[#102B20]'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveIndex(idx)}
              className="group text-left flex flex-col cursor-pointer focus-visible:outline-2"
            >
              <div
                className={`w-full overflow-hidden bg-[#102B20] mb-3 ${
                  idx % 3 === 1 ? 'aspect-[3/4]' : 'aspect-[4/3]'
                }`}
              >
                <SafeImage
                  src={item.imageUrl}
                  alt={item.alt || item.title}
                  objectPosition={item.imagePosition || 'center center'}
                  scaleClass={cropFor(item.imageUrl)}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="flex items-center gap-2 text-[11px] tracking-[0.08em] uppercase text-[#72523B]">
                <span>{item.category}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {item.sourceStatus === 'verified-stable-photo'
                    ? 'Stable archive'
                    : 'Illustrative placeholder'}
                </span>
              </div>
              <h2 className="font-serif text-xl text-[#102B20] mt-1">{item.title}</h2>
            </button>
          ))}
        </div>
      </section>

      <AnimatePresence>
        {activeItem && activeIndex !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setActiveIndex(null)}
            className="fixed inset-0 z-[80] bg-[#091B15]/95 text-[#F5F0E6] flex flex-col items-center justify-center p-4 md:p-10"
            role="dialog"
            aria-modal="true"
          >
            <button
              type="button"
              onClick={() => setActiveIndex(null)}
              aria-label="Close lightbox"
              className="absolute top-6 right-6 p-2 text-[#F5F0E6]/80 hover:text-[#C5A46D] cursor-pointer"
            >
              <X className="w-6 h-6" />
            </button>

            <div
              onClick={(e) => e.stopPropagation()}
              className="relative max-w-5xl w-full flex flex-col items-center"
            >
              <div className="w-full max-h-[72vh] overflow-hidden bg-black flex items-center justify-center">
                <SafeImage
                  src={activeItem.imageUrl}
                  alt={activeItem.alt || activeItem.title}
                  objectPosition={activeItem.imagePosition || 'center center'}
                  scaleClass={
                    activeItem.imageUrl === ASSETS.stablesWoodland
                      ? 'scale-[1.35]'
                      : activeItem.imageUrl === ASSETS.showjumping
                      ? 'scale-[1.38]'
                      : ''
                  }
                  className="max-h-[72vh] w-auto object-contain"
                />
              </div>
              <div className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-5">
                <div>
                  <h3 className="font-serif text-2xl">{activeItem.title}</h3>
                  {activeItem.caption && (
                    <p className="text-xs text-[#F5F0E6]/65 mt-1">{activeItem.caption}</p>
                  )}
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <button
                    type="button"
                    aria-label="Previous photograph"
                    onClick={() =>
                      setActiveIndex((activeIndex - 1 + filtered.length) % filtered.length)
                    }
                    className="p-2.5 border border-[#F5F0E6]/25 hover:border-[#C5A46D] cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="font-mono text-xs tabular-nums text-[#F5F0E6]/70">
                    {activeIndex + 1} / {filtered.length}
                  </span>
                  <button
                    type="button"
                    aria-label="Next photograph"
                    onClick={() => setActiveIndex((activeIndex + 1) % filtered.length)}
                    className="p-2.5 border border-[#F5F0E6]/25 hover:border-[#C5A46D] cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
