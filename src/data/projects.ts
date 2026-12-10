export type ProjectVisual = 'arch' | 'cal' | 'enso' | 'grid'

export interface ProjectTheme {
  bg: string
  fg: string
  ac: string
  font: string
}

export interface Project {
  id: string
  name: string
  address: string
  description: string
  stack: string[]
  liveUrl?: string
  theme: ProjectTheme
  brand: string
  nav: string[]
  cta: string
  heading: string
  sub: string
  visual: ProjectVisual
  cards: [string, string][]
}

export const projects: Project[] = [
  {
    id: 'krib',
    name: 'KRiB Resort',
    address: 'krib-resort',
    description:
      'Booking platform for two vacation rental properties in the Philippines, with double-booking prevention, held dates, and two-way Airbnb calendar sync.',
    stack: ['React 19', 'Vite', 'TanStack Router', 'Supabase', 'Semaphore'],
    theme: { bg: '#1b120e', fg: '#ecd9c8', ac: '#c4764a', font: "'Cormorant Garamond',serif" },
    brand: 'KRiB',
    nav: ['Stays', 'Gallery', 'Book'],
    cta: 'Check dates',
    heading: 'Two stays. One quiet escape.',
    sub: 'Pick your dates and we hold them while you finish booking.',
    visual: 'arch',
    cards: [
      ['Dates held', 'Your dates stay reserved while you book.'],
      ['Synced with Airbnb', 'One calendar, so no double bookings.'],
      ['Text updates', 'Booking news reaches you by SMS.'],
    ],
  },
  {
    id: 'premier',
    name: 'Premier Rentals',
    address: 'premier-rentalss-7x33.vercel.app',
    description:
      'Luxury resort booking platform with a client-facing availability calendar connected to Supabase and online payments through PayMongo.',
    stack: ['Supabase', 'PayMongo', 'TypeScript'],
    liveUrl: 'https://premier-rentalss-7x33.vercel.app',
    theme: { bg: '#eef0ee', fg: '#14233a', ac: '#1f5f7a', font: 'Georgia,serif' },
    brand: 'Premier',
    nav: ['Resorts', 'Rates', 'Contact'],
    cta: 'Reserve',
    heading: 'Resort stays, booked in minutes.',
    sub: "See what's open on the calendar and pay online.",
    visual: 'cal',
    cards: [
      ['Live availability', 'Open dates update as bookings come in.'],
      ['Pay online', 'Checkout runs through PayMongo.'],
      ['Resort details', 'Rooms, rates, and policies in one place.'],
    ],
  },
  {
    id: 'yuhrum',
    name: 'Yuhrum Villas',
    address: 'yuh-rum.vercel.app',
    description:
      'Luxury, minimalist villa rental site with a Japanese-influenced design and a Gemini-powered concierge chatbot.',
    stack: ['Gemini concierge', 'Minimalist design'],
    liveUrl: 'https://yuh-rum.vercel.app',
    theme: { bg: '#e6e7e2', fg: '#1b1b1b', ac: '#b3302a', font: "'Syne',system-ui,sans-serif" },
    brand: 'Yuhrum',
    nav: ['Villas', 'Stay', 'Concierge'],
    cta: 'Enquire',
    heading: 'Quiet villas, Japanese in spirit.',
    sub: 'Minimal spaces to slow down in. Ask the concierge anything.',
    visual: 'enso',
    cards: [
      ['The villas', 'Calm, minimal spaces.'],
      ['Concierge chat', 'Ask a question and get an answer.'],
      ['Plan your stay', 'Dates, rates, and enquiries.'],
    ],
  },
  {
    id: 'techelite',
    name: 'TechElite',
    address: 'ecomm-psi-eight.vercel.app',
    description:
      'Full-stack e-commerce platform with a storefront, account auth, an admin panel, order management, and atomic checkout through a Supabase RPC.',
    stack: ['React', 'Vite', 'TypeScript', 'Tailwind v4', 'Supabase', 'Zustand'],
    liveUrl: 'https://ecomm-psi-eight.vercel.app',
    theme: { bg: '#f7f7f5', fg: '#0a0a0a', ac: '#0a0a0a', font: 'system-ui,sans-serif' },
    brand: 'TechElite',
    nav: ['Shop', 'Deals', 'Account'],
    cta: 'Cart',
    heading: 'Tech worth ordering.',
    sub: 'Browse the storefront and place an order in a few taps.',
    visual: 'grid',
    cards: [
      ['Storefront', 'Browse and filter products.'],
      ['Order management', 'Track every order from the admin panel.'],
      ['Reliable checkout', 'Each order is placed in one atomic step.'],
    ],
  },
]

export const CAL_HIGHLIGHTS = [3, 4, 5, 10, 11, 17, 18, 19, 24, 31]