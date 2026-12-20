import { LessonItem } from '../types';
import { ASSETS } from '../data/assetManifest';
import { SafeImage } from '../components/SafeImage';

interface LessonsPageProps {
  lessons: LessonItem[];
  onOpenBooking: (activity?: string) => void;
}

export function LessonsPage({ lessons, onOpenBooking }: LessonsPageProps) {
  return (
    <div className="pt-[72px] bg-[#F5F0E6] text-[#171A17] min-h-screen">
      <section className="max-w-[1360px] mx-auto px-6 md:px-10 py-20 md:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch mb-20">
          <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
            <p className="text-[11px] tracking-[0.22em] uppercase text-[#72523B]">Riding Lessons</p>
            <h1 className="font-serif text-[clamp(2.6rem,4.8vw,4.2rem)] leading-[1.05] text-[#102B20]">
              Calm, Progressive Riding Instruction
            </h1>
            <p className="text-[15px] text-[#171A17]/78 leading-[1.8]">
              Whether you are discovering balance at the walk for the first time or refining rhythm
              and flatwork, Flame Tree Stables pairs thoughtful horsemanship with a quiet arena
              environment. Lesson rates, instructor qualifications, and age guidelines are shared
              directly upon enquiry rather than assumed here.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => onOpenBooking('Horse Riding Lessons')}
                className="px-7 py-3.5 bg-[#102B20] text-[#F5F0E6] text-xs tracking-[0.14em] uppercase hover:bg-[#091B15] transition-colors cursor-pointer"
              >
                Enquire About Lessons
              </button>
            </div>
          </div>
          <div className="lg:col-span-6 overflow-hidden bg-[#102B20] min-h-[340px]">
            <SafeImage
              src={ASSETS.ridingLesson}
              alt="Riding lesson in an outdoor arena surrounded by trees"
              objectPosition="center 35%"
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        <div className="divide-y divide-[#102B20]/15 border-t border-b border-[#102B20]/15">
          {lessons.map((lesson, idx) => (
            <article
              key={lesson.id}
              className="py-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
            >
              <div className="lg:col-span-4 space-y-2">
                <p className="font-mono text-xs text-[#72523B] tracking-[0.08em]">
                  0{idx + 1} · {lesson.level.toUpperCase()}
                </p>
                <h2 className="font-serif text-3xl text-[#102B20]">{lesson.title}</h2>
              </div>
              <div className="lg:col-span-6 space-y-3">
                <p className="text-[15px] text-[#171A17]/82 leading-relaxed">{lesson.summary}</p>
                {lesson.focus && (
                  <p className="text-sm text-[#171A17]/68 leading-relaxed">
                    <span className="font-medium text-[#102B20]">Session focus: </span>
                    {lesson.focus}
                  </p>
                )}
                <p className="text-xs text-[#72523B]">
                  {lesson.agePolicyNote || 'Age suitability confirmed on enquiry.'} ·{' '}
                  {lesson.priceNote || 'Rates shared on enquiry'}
                </p>
              </div>
              <div className="lg:col-span-2 lg:text-right pt-1">
                <button
                  type="button"
                  onClick={() => onOpenBooking(lesson.title)}
                  className="text-xs tracking-[0.14em] uppercase text-[#102B20] border-b border-[#C5A46D] pb-1 hover:text-[#72523B] transition-colors cursor-pointer"
                >
                  Book Enquiry
                </button>
              </div>
            </article>
          ))}
        </div>

        <div className="mt-16 p-8 md:p-10 bg-white border border-[#102B20]/10 max-w-4xl">
          <p className="text-[11px] tracking-[0.18em] uppercase text-[#72523B] mb-2">
            Safety & Preparation Note
          </p>
          <p className="text-sm text-[#171A17]/78 leading-[1.8]">
            Horse riding carries inherent risks and is never risk-free. All participants are asked
            to arrive in comfortable long trousers and sturdy closed-toe footwear, and to follow
            helmet requirements and ground-safety briefings given by the stable team prior to every
            session.
          </p>
        </div>
      </section>
    </div>
  );
}
