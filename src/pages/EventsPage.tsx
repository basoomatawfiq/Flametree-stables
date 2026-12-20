import { EventItem } from '../types';
import { ASSETS } from '../data/assetManifest';
import { SafeImage } from '../components/SafeImage';

interface EventsPageProps {
  events: EventItem[];
  onOpenBooking: (activity?: string) => void;
}

export function EventsPage({ events, onOpenBooking }: EventsPageProps) {
  return (
    <div className="pt-[72px] bg-[#F5F0E6] text-[#171A17] min-h-screen">
      <section className="max-w-[1360px] mx-auto px-6 md:px-10 py-20 md:py-24">
        <p className="text-[11px] tracking-[0.22em] uppercase text-[#72523B] mb-4">
          Events & Activities
        </p>
        <h1 className="font-serif text-[clamp(2.6rem,5vw,4.2rem)] leading-[1.06] text-[#102B20] max-w-3xl mb-6">
          Gatherings, Competitions & Seasonal Days
        </h1>
        <p className="text-[15px] text-[#171A17]/75 leading-[1.8] max-w-2xl mb-14">
          Only confirmed upcoming event dates are published here once approved by the stable team.
          You can also enquire about private group visits, school outings, or equestrian days.
        </p>

        <div className="space-y-12">
          {events.map((ev) => (
            <article
              key={ev.id}
              className="grid grid-cols-1 lg:grid-cols-12 gap-8 bg-white border border-[#102B20]/10 items-stretch"
            >
              <div className="lg:col-span-5 aspect-[4/3] lg:aspect-auto overflow-hidden bg-[#102B20]">
                <SafeImage
                  src={ev.imageUrl || ASSETS.showjumping}
                  alt={ev.title}
                  objectPosition={ev.imageUrl === ASSETS.showjumping ? '54% 26%' : 'center center'}
                  scaleClass={ev.imageUrl === ASSETS.showjumping ? 'scale-[1.38]' : ''}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="lg:col-span-7 p-8 md:p-10 flex flex-col justify-between space-y-6">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] tracking-[0.12em] uppercase text-[#72523B]">
                    <span>{ev.category.replace(/-/g, ' ')}</span>
                    <span aria-hidden="true">·</span>
                    <span>{ev.dateLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>{ev.status.replace(/-/g, ' ')}</span>
                  </div>
                  <h2 className="font-serif text-3xl md:text-4xl text-[#102B20]">{ev.title}</h2>
                  <p className="text-[15px] text-[#171A17]/78 leading-[1.8]">{ev.summary}</p>
                </div>
                <div>
                  <button
                    type="button"
                    onClick={() => onOpenBooking(`Event / Group Enquiry: ${ev.title}`)}
                    className="px-6 py-3 bg-[#102B20] text-[#F5F0E6] text-xs tracking-[0.14em] uppercase hover:bg-[#091B15] transition-colors cursor-pointer"
                  >
                    Enquire About Events
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>

        <div className="mt-20 bg-[#102B20] text-[#F5F0E6] p-10 md:p-14 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-8 space-y-3">
            <p className="text-[11px] tracking-[0.2em] uppercase text-[#C5A46D]">Private Groups</p>
            <h2 className="font-serif text-3xl md:text-4xl">
              Planning a Family Day, School Visit, or Club Gathering?
            </h2>
            <p className="text-sm text-[#F5F0E6]/75 max-w-xl leading-relaxed">
              Share your preferred date, participant count, and riding background so our team can
              confirm whether the grounds and horses are available to host your group.
            </p>
          </div>
          <div className="lg:col-span-4 lg:text-right">
            <button
              type="button"
              onClick={() => onOpenBooking('Private Group / Event Enquiry')}
              className="px-7 py-3.5 bg-[#C5A46D] text-[#091B15] text-xs tracking-[0.14em] uppercase font-semibold hover:bg-[#d6b885] transition-colors cursor-pointer"
            >
              Submit Group Enquiry
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
