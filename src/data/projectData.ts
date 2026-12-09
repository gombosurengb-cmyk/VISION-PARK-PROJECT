export interface ProjectVisual {
  id: string;
  label: string;
  title: string;
  caption: string;
  src: string;
  aspectClass: string;
}

export const PROJECT_VISUALS: ProjectVisual[] = [
  {
    id: 'front-panorama',
    label: 'Үндсэн төрх',
    title: 'Төслийн ерөнхий төрх',
    caption: 'Хүрээлэн болон хотын орчны уулзвар дахь Vision Park хоёр цамхаг',
    src: '/assets/aistudio/image_cebee55d.png',
    aspectClass: 'aspect-video',
  },
  {
    id: 'park-walkway',
    label: 'Хүрээлэн талаас',
    title: 'Цэцэрлэгт хүрээлэнгийн харагдац',
    caption: 'Ногоон зүлэг, явган хүний зам болон нарны гэрэлтүүлэгтэй орчин',
    src: '/assets/aistudio/image_f137728c.png',
    aspectClass: 'aspect-[4/3]',
  },
  {
    id: 'south-facade',
    label: 'Урд фасад',
    title: 'Хоёр жигүүрийн фасад',
    caption: 'Тунгалаг шилэн фасад болон орчин үеийн хэвтээ хийцлэлийн зохицол',
    src: '/assets/aistudio/image_9f5a2509.png',
    aspectClass: 'aspect-[4/3]',
  },
  {
    id: 'corner-view',
    label: 'Булангийн харагдац',
    title: 'Өргөн чөлөөний булан',
    caption: 'Шатласан стилобат хэсэг болон дугуйрсан булангийн архитектур',
    src: '/assets/aistudio/image_b9b81769.png',
    aspectClass: 'aspect-[4/3]',
  },
  {
    id: 'podium-entrance',
    label: 'Төв орц',
    title: 'Стилобат ба үндсэн орц',
    caption: 'Авто замын уулзвараас угтах уран барилгын шийдэл бүхий нүүр хэсэг',
    src: '/assets/aistudio/image_3c019277.png',
    aspectClass: 'aspect-[4/3]',
  },
  {
    id: 'evening-angle',
    label: 'Баруун жигүүр',
    title: 'Архитектурын гэрэлтүүлэг',
    caption: 'Оройн гэрэлтүүлэгтэй фасад болон эсрэг талаас харагдах ерөнхий дүр төрх',
    src: '/assets/aistudio/image_ea418297.png',
    aspectClass: 'aspect-[4/3]',
  },
];

export type AreaCategory = 'all' | '2' | '3' | '4' | 'penthouse';

export interface ResidenceAreaOption {
  id: string;
  sqm: number;
  category: Exclude<AreaCategory, 'all'>;
  roomLabel: string;
  name: string;
  orientation: string;
  description: string;
  layoutVariant: 'compact' | 'corner' | 'terrace' | 'grand' | 'penthouse';
}

export const RESIDENCE_AREAS: ResidenceAreaOption[] = [
  {
    id: 'area-68',
    sqm: 68,
    category: '2',
    roomLabel: '2 өрөө',
    name: 'Парк харагдацтай орон зай',
    orientation: 'Зүүн болон өмнөд чиглэл',
    description: 'Өдрийн гэрэл сайтай, цэцэрлэгт хүрээлэнгийн зүг рүү харсан төлөвлөлт.',
    layoutVariant: 'compact',
  },
  {
    id: 'area-88',
    sqm: 88,
    category: '2',
    roomLabel: '2 өрөө',
    name: 'Булангийн саруул төлөвлөлт',
    orientation: 'Хоёр талын панорамик цонх',
    description: 'Зочны хэсэг болон унтлагын өрөөг тусгаарласан тэнцвэртэй орон зай.',
    layoutVariant: 'corner',
  },
  {
    id: 'area-116',
    sqm: 116,
    category: '3',
    roomLabel: '3 өрөө',
    name: 'Террастай гэр бүлийн төлөвлөлт',
    orientation: 'Өмнөд цэцэрлэгт хүрээлэн',
    description: 'Уужим зочны өрөө болон задгай террасыг хослуулсан шийдэл.',
    layoutVariant: 'terrace',
  },
  {
    id: 'area-148',
    sqm: 148,
    category: '4',
    roomLabel: '4 өрөө',
    name: 'Гранд резиденс',
    orientation: 'Гурван талын харагдац',
    description: 'Гэр бүлийн гишүүн бүрийн хувийн орон зайг хүндэтгэсэн уужим зохион байгуулалт.',
    layoutVariant: 'grand',
  },
  {
    id: 'area-215',
    sqm: 215,
    category: 'penthouse',
    roomLabel: 'Пентхаус',
    name: 'Дээд давхрын онцгой орон зай',
    orientation: 'Бүтэн хүрээлэнгийн панорам',
    description: 'Хот болон байгалийн үзэмжийг бүхэлд нь тольдох дээд зэрэглэлийн төлөвлөлт.',
    layoutVariant: 'penthouse',
  },
];

export interface LocationDirection {
  id: string;
  direction: string;
  title: string;
  note: string;
}

export const LOCATION_DIRECTIONS: LocationDirection[] = [
  {
    id: 'south',
    direction: 'Өмнө зүг',
    title: 'Богд хан уул болон цэцэрлэгт хүрээлэн',
    note: 'Халхлах барилгагүй, байгалийн уудам харагдац',
  },
  {
    id: 'east',
    direction: 'Зүүн тал',
    title: 'Ногоон байгууламж, явган бүс',
    note: 'Нам гүм цэцэрлэгт хүрээлэнгийн шууд гарц',
  },
  {
    id: 'west',
    direction: 'Баруун тал',
    title: 'Голын эргийн цэвэр агаарын урсгал',
    note: 'Байгалийн бичил уур амьсгалтай тайван бүс',
  },
  {
    id: 'north',
    direction: 'Хойд зүг',
    title: 'Хотын төвийн үндсэн холбоос',
    note: 'Төв зам руу саадгүй гарах дэд бүтэц',
  },
];
