export interface AssetManifestEntry {
  id: string;
  label: string;
  path: string;
  aspect: string;
  objectPosition: string;
  scaleClass?: string;
  sourceStatus: 'illustrative-placeholder' | 'verified-stable-photo';
  replacementChecklist: string;
}

export const ASSETS = {
  heroTrail: '/src/assets/images/hero_equestrian_trail_1797763201341.jpg',
  stablesWoodland: '/src/assets/images/stables_woodland_estate_1797763200518.jpg',
  ridingLesson: '/src/assets/images/riding_lesson_arena_1797763202380.jpg',
  countrysideHack: '/src/assets/images/countryside_hack_uganda_1797763202712.jpg',
  horsePortrait: '/src/assets/images/horse_portrait_bay_1797763203859.jpg',
  showjumping: '/src/assets/images/showjumping_equator_event_1797763202226.jpg',
} as const;

export const ASSET_MANIFEST: AssetManifestEntry[] = [
  {
    id: 'asset-hero',
    label: 'Homepage Hero — Woodland Trail',
    path: ASSETS.heroTrail,
    aspect: '16:9',
    objectPosition: 'center center',
    sourceStatus: 'illustrative-placeholder',
    replacementChecklist: 'Replace with high-resolution landscape photo of a Flame Tree Stables horse & rider beneath the Kijabijo flame trees.',
  },
  {
    id: 'asset-stables',
    label: 'Stables & Paddock Grounds',
    path: ASSETS.stablesWoodland,
    aspect: '4:3',
    objectPosition: '88% 60%',
    scaleClass: 'scale-[1.35]',
    sourceStatus: 'illustrative-placeholder',
    replacementChecklist: 'Replace with authentic daytime photography of the Flame Tree Stables barns, turnout paddocks, and Gayaza woodland.',
  },
  {
    id: 'asset-lesson',
    label: 'Arena Riding Lesson',
    path: ASSETS.ridingLesson,
    aspect: '4:3',
    objectPosition: 'center 35%',
    sourceStatus: 'illustrative-placeholder',
    replacementChecklist: 'Replace with confirmed photo of a riding lesson in the Flame Tree Stables arena with written participant consent.',
  },
  {
    id: 'asset-countryside',
    label: 'Countryside Ride — Gayaza Trails',
    path: ASSETS.countrysideHack,
    aspect: '4:3',
    objectPosition: 'center center',
    sourceStatus: 'illustrative-placeholder',
    replacementChecklist: 'Replace with genuine trail ride photograph from the surrounding Kijabijo / Wakiso countryside.',
  },
  {
    id: 'asset-horse-portrait',
    label: 'Horse Portrait — Stable Doorway',
    path: ASSETS.horsePortrait,
    aspect: '3:4',
    objectPosition: 'center 25%',
    sourceStatus: 'illustrative-placeholder',
    replacementChecklist: 'Replace with individual verified portraits of each horse via the Admin Dashboard Horse Manager.',
  },
  {
    id: 'asset-event',
    label: 'Show Jumping / Equestrian Event',
    path: ASSETS.showjumping,
    aspect: '4:3',
    objectPosition: '54% 26%',
    scaleClass: 'scale-[1.38]',
    sourceStatus: 'illustrative-placeholder',
    replacementChecklist: 'Replace with archival photography from the Flame Tree Stables Equator Event or upcoming confirmed gymkhanas.',
  },
];
