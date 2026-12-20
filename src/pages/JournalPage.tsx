import { useState } from 'react';
import { ArrowRight, X } from 'lucide-react';
import { ArticleItem } from '../types';

interface JournalPageProps {
  articles: ArticleItem[];
}

export function JournalPage({ articles }: JournalPageProps) {
  const [selected, setSelected] = useState<ArticleItem | null>(null);

  return (
    <div className="pt-[72px] bg-[#F5F0E6] text-[#171A17] min-h-screen">
      <section className="max-w-[1160px] mx-auto px-6 md:px-10 py-20 md:py-24">
        <p className="text-[11px] tracking-[0.22em] uppercase text-[#72523B] mb-4">Journal</p>
        <h1 className="font-serif text-[clamp(2.6rem,5vw,4.2rem)] leading-[1.06] text-[#102B20] max-w-3xl mb-6">
          Notes on Horsemanship & Countryside Riding
        </h1>
        <p className="text-[15px] text-[#171A17]/75 leading-[1.8] max-w-2xl mb-14">
          An editorial library ready for approved advice on beginner riding, horse care in Uganda,
          and discovering equestrian life near Kampala.
        </p>

        <div className="divide-y divide-[#102B20]/15 border-t border-b border-[#102B20]/15">
          {articles.map((article, idx) => (
            <article key={article.id} className="py-10 grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
              <div className="md:col-span-3 space-y-1">
                <p className="font-mono text-xs text-[#72523B]">0{idx + 1}</p>
                <p className="text-xs tracking-[0.06em] text-[#72523B]">{article.category}</p>
                {article.dateLabel && (
                  <p className="text-[11px] text-[#171A17]/50">{article.dateLabel}</p>
                )}
              </div>
              <div className="md:col-span-7 space-y-3">
                <h2 className="font-serif text-3xl text-[#102B20] leading-snug">{article.title}</h2>
                <p className="text-sm text-[#171A17]/75 leading-relaxed">{article.excerpt}</p>
              </div>
              <div className="md:col-span-2 md:text-right pt-1">
                <button
                  type="button"
                  onClick={() => setSelected(article)}
                  className="inline-flex items-center gap-1.5 text-xs tracking-[0.14em] uppercase text-[#102B20] border-b border-[#C5A46D] pb-1 hover:text-[#72523B] cursor-pointer"
                >
                  Read <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {selected && (
        <div
          onClick={() => setSelected(null)}
          className="fixed inset-0 z-[75] bg-[#091B15]/80 flex items-center justify-center p-4 md:p-8"
          role="dialog"
          aria-modal="true"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#F5F0E6] text-[#171A17] max-w-2xl w-full p-8 md:p-12 max-h-[85vh] overflow-y-auto shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4 pb-6 border-b border-[#102B20]/15">
              <div>
                <p className="text-[11px] tracking-[0.18em] uppercase text-[#72523B] mb-2">
                  {selected.category}
                </p>
                <h2 className="font-serif text-3xl text-[#102B20]">{selected.title}</h2>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close article"
                className="p-2 hover:opacity-65 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="pt-6 space-y-5 text-[15px] text-[#171A17]/82 leading-[1.85]">
              <p className="font-serif italic text-xl text-[#102B20]">{selected.excerpt}</p>
              <p>{selected.body}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
