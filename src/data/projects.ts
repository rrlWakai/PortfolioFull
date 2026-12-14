export interface Project {
  id: string
  name: string
  address: string
  description: string
  stack: string[]
  liveUrl: string
  embedAllowed: boolean
}

export const projects: Project[] = [
  {
    id: 'krib',
    name: 'KRiB Properties',
    address: 'https://kribproperties.com/',
    description:
      'Booking platform for two vacation rental properties in the Philippines, with double-booking prevention, held dates, and two-way Airbnb calendar sync.',
    stack: ['React 19', 'Vite', 'TanStack Router', 'Supabase', 'Semaphore'],
    liveUrl: 'https://kribproperties.com/',
    embedAllowed: true,
  },
  {
    id: 'premier',
    name: 'Premier Rentals',
    address: 'https://premier-rentalss-7x33.vercel.app/',
    description:
      'Luxury resort booking platform with a client-facing availability calendar connected to Supabase and online payments through PayMongo.',
    stack: ['Supabase', 'PayMongo', 'TypeScript'],
    liveUrl: 'https://premier-rentalss-7x33.vercel.app/',
    embedAllowed: false,
  },
  {
    id: 'yuhrum',
    name: 'Yuhrum Villas',
    address: 'https://yuh-rum.vercel.app/',
    description:
      'Luxury, minimalist villa rental site with a Japanese-influenced design and a Gemini-powered concierge chatbot.',
    stack: ['Gemini concierge', 'Minimalist design'],
    liveUrl: 'https://yuh-rum.vercel.app/',
    embedAllowed: false,
  },
]