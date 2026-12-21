import { projects } from './projects'

export const SITE_URL = 'https://rrl-rhen.vercel.app'
export const PERSON_DESCRIPTION =
  "I'm a freelance full-stack web developer in the Philippines. I build websites and booking systems for independent resorts, villas, and hotels."

export interface SeoRoute {
  path: string
  title: string
  description: string
}

const coreRoutes: SeoRoute[] = [
  {
    path: '/',
    title: 'Rhen-Rhen Lumbo | Resort Booking Website Developer Philippines',
    description:
      "I'm Rhen-Rhen Lumbo, a freelance web developer in the Philippines building booking websites and reservation systems for independent resorts, villas, and hotels.",
  },
  {
    path: '/services/',
    title: 'Villa Booking System Developer Philippines | Rhen-Rhen Lumbo',
    description:
      'Booking systems for villas and resorts, resort websites, and redesigns for independent hospitality businesses in the Philippines.',
  },
  {
    path: '/projects/',
    title: 'Hospitality Website Projects | Rhen-Rhen Lumbo',
    description:
      'Selected booking, resort, villa, and web projects by Rhen-Rhen Lumbo, with project details and links.',
  },
  {
    path: '/about/',
    title: 'About Rhen-Rhen Lumbo | Freelance Web Developer in the Philippines',
    description:
      'Meet Rhen-Rhen Lumbo, a freelance full-stack web developer building websites and booking systems for independent resorts, villas, and hotels.',
  },
  {
    path: '/faq/',
    title: 'Resort Website & Booking System FAQ | Rhen-Rhen Lumbo',
    description:
      'Clear answers about website costs, timelines, online payments, double bookings, and support for resort and villa owners.',
  },
  {
    path: '/contact/',
    title: 'Contact Rhen-Rhen Lumbo | Resort Website Developer',
    description:
      'Discuss a website or booking system for your independent resort, villa, or hotel with Rhen-Rhen Lumbo.',
  },
  {
    path: '/certifications/',
    title: 'Certificates | Rhen-Rhen Lumbo',
    description:
      'View Rhen-Rhen Lumbo’s software development, networking, and technology certificates.',
  },
  {
    path: '/tech-stack/',
    title: 'Tech Stack | Rhen-Rhen Lumbo',
    description:
      'React, TypeScript, Supabase, and other tools for building booking systems for resorts and villas in the Philippines.',
  },
]

export const INDEXABLE_ROUTES: SeoRoute[] = [
  ...coreRoutes,
  ...projects.map((project) => ({
    path: `/projects/${project.id}/`,
    title: `${project.name} Case Study | Rhen-Rhen Lumbo`,
    description: project.description,
  })),
]

export function normalizePath(path: string): string {
  const pathname = path.split(/[?#]/, 1)[0] || '/'
  return pathname.replace(/\/+$/, '') || '/'
}

export function getSeoRoute(path: string): SeoRoute {
  const normalizedPath = normalizePath(path)
  return (
    INDEXABLE_ROUTES.find((route) => normalizePath(route.path) === normalizedPath) ??
    INDEXABLE_ROUTES[0]
  )
}

export function getStructuredData(path: string) {
  const route = getSeoRoute(path)
  const canonicalUrl = `${SITE_URL}${route.path === '/' ? '/' : route.path}`

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Person',
        '@id': `${SITE_URL}/#person`,
        name: 'Rhen-Rhen Lumbo',
        url: `${SITE_URL}/`,
        jobTitle: 'freelance full-stack web developer',
        description: PERSON_DESCRIPTION,
      },
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#website`,
        name: 'Rhen-Rhen Lumbo',
        url: `${SITE_URL}/`,
        inLanguage: 'en',
        publisher: { '@id': `${SITE_URL}/#person` },
      },
      {
        '@type': 'WebPage',
        name: route.title,
        description: route.description,
        url: canonicalUrl,
        isPartOf: { '@id': `${SITE_URL}/#website` },
        about: { '@id': `${SITE_URL}/#person` },
        inLanguage: 'en',
      },
    ],
  }
}
