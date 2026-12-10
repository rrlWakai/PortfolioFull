export interface GalleryItem {
  id: 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G'
  label: string
  alt: string
  src?: string
  width?: number
  height?: number
  objectPosition?: string
  credit?: { name: string; url: string }
  fallbackClass: string
}

export const galleryItems: GalleryItem[] = [
  {
    id: 'A',
    label: 'Dusk by the sea',
    alt: 'Tropical villa exterior with glowing pool and warm architectural lighting at twilight',
    src: 'https://images.unsplash.com/photo-1759372945658-1e9f56e751bd',
    width: 2250,
    height: 2250,
    objectPosition: '50% 50%',
    credit: { name: 'kadek wahyudi', url: 'https://unsplash.com/photos/tropical-villa-with-pool-at-twilight-oVnKC7wiQjA' },
    fallbackClass: 'gl-fb-a',
  },
  {
    id: 'B',
    label: 'Pool deck',
    alt: 'Wooden lounge chairs lined up along a serene resort dock beside calm coastal water',
    src: 'https://images.unsplash.com/photo-1584132869994-873f9363a562',
    width: 3750,
    height: 2500,
    objectPosition: '50% 55%',
    credit: { name: 'Sasha Kaunas', url: 'https://unsplash.com/photos/brown-wooden-beach-lounge-chairs-on-brown-wooden-dock-during-daytime-G6eXUCi8JgA' },
    fallbackClass: 'gl-fb-b',
  },
  {
    id: 'C',
    label: 'Clay arches',
    alt: 'Green palm fronds casting soft shadows against a sun-washed white architectural wall',
    src: 'https://images.unsplash.com/photo-1630085613769-f119154fb900',
    width: 4119,
    height: 6179,
    objectPosition: '50% 45%',
    credit: { name: 'Miguel Hernández', url: 'https://unsplash.com/photos/green-palm-tree-near-white-wall-MxTFmj8jWUQ' },
    fallbackClass: 'gl-fb-c',
  },
  {
    id: 'D',
    label: 'Portrait',
    alt: 'Monochrome portrait',
    objectPosition: '50% 25%',
    fallbackClass: 'gl-fb-d',
  },
  {
    id: 'E',
    label: 'First light',
    alt: 'Calm sea horizon under soft golden-hour clouds at first light',
    src: 'https://images.unsplash.com/photo-1503803548695-c2a7b4a5b875',
    width: 5347,
    height: 3565,
    objectPosition: '50% 55%',
    credit: { name: 'Sebastien Gabriel', url: 'https://unsplash.com/photos/sea-under-white-clouds-at-golden-hour--IMlv9Jlb24' },
    fallbackClass: 'gl-fb-e',
  },
  {
    id: 'F',
    label: 'Courtyard',
    alt: 'Quiet courtyard framed by traditional architecture and a central green tree',
    src: 'https://images.unsplash.com/photo-1784308992954-6c953b02f0a0',
    width: 6000,
    height: 3376,
    objectPosition: '50% 50%',
    credit: { name: 'Shruti Singh', url: 'https://unsplash.com/photos/traditional-buildings-surround-a-green-courtyard-with-a-central-tree-NIyn7Rt_FdY' },
    fallbackClass: 'gl-fb-f',
  },
  {
    id: 'G',
    label: 'Night sky',
    alt: 'Warm glowing lanterns suspended against the evening sky',
    src: 'https://images.unsplash.com/photo-1601658996129-431877c1d0e5',
    width: 4032,
    height: 3024,
    objectPosition: '45% 45%',
    credit: { name: 'Billy Kwok', url: 'https://unsplash.com/photos/selective-focus-photography-of-assorted-color-hanging-lanterns-6NmTrKNKgWA' },
    fallbackClass: 'gl-fb-g',
  },
]