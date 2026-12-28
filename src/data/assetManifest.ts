export interface AssetManifestEntry {
  id: string;
  label: string;
  path: string;
  aspect: string;
  objectPosition: string;
  scaleClass?: string;
}

const assetPath = (path: string) => `${import.meta.env.BASE_URL}${path}`;

export const ASSETS = {
  heroTrail: assetPath('src/assets/images/hero_equestrian_trail_1797763201341.jpg'),
  stablesWoodland: assetPath('src/assets/images/stables_woodland_estate_1797763200518.jpg'),
  ridingLesson: assetPath('src/assets/images/riding_lesson_arena_1797763202380.jpg'),
  countrysideHack: assetPath('src/assets/images/countryside_hack_uganda_1797763202712.jpg'),
  horsePortrait: assetPath('src/assets/images/horse_portrait_bay_1797763203859.jpg'),
  showjumping: assetPath('src/assets/images/showjumping_equator_event_1797763202226.jpg'),
} as const;

export const ASSET_MANIFEST: AssetManifestEntry[] = [
  {
    id: 'asset-hero',
    label: 'Homepage Hero — Woodland Trail',
    path: ASSETS.heroTrail,
    aspect: '16:9',
    objectPosition: 'center center',
  },
  {
    id: 'asset-stables',
    label: 'Stables & Paddock Grounds',
    path: ASSETS.stablesWoodland,
    aspect: '4:3',
    objectPosition: '88% 60%',
    scaleClass: 'scale-[1.35]',
  },
  {
    id: 'asset-lesson',
    label: 'Arena Riding Lesson',
    path: ASSETS.ridingLesson,
    aspect: '4:3',
    objectPosition: 'center 35%',
  },
  {
    id: 'asset-countryside',
    label: 'Countryside Ride — Gayaza Trails',
    path: ASSETS.countrysideHack,
    aspect: '4:3',
    objectPosition: 'center center',
  },
  {
    id: 'asset-horse-portrait',
    label: 'Horse Portrait — Stable Doorway',
    path: ASSETS.horsePortrait,
    aspect: '3:4',
    objectPosition: 'center 25%',
  },
  {
    id: 'asset-event',
    label: 'Show Jumping / Equestrian Event',
    path: ASSETS.showjumping,
    aspect: '4:3',
    objectPosition: '54% 26%',
    scaleClass: 'scale-[1.38]',
  },
];
