import type { LucideIcon } from 'lucide-react'
import {
  SiReact, SiVite, SiTailwindcss, SiTypescript,
  SiSupabase, SiNodedotjs, SiPostgresql,
  SiGithub, SiVercel,
  SiFreecodecamp, SiCisco, SiFramer, SiGreensock, SiLaravel,
  SiWireshark, SiHoppscotch, SiFlutter, SiDart, SiFigma, SiPinterest,
} from 'react-icons/si'
import { SquareTerminal, Wand2, Layers, MessageSquareText } from 'lucide-react'
import { projects } from './projects'

export interface TechItem {
  name: string
  color: string
  icon: 'lucide' | 'simple'
  lucideIcon?: LucideIcon
  simpleIcon?: React.ComponentType<{ size?: number | string; className?: string }>
  description: string
}

export interface TechGroup {
  category: string
  items: TechItem[]
}

export const techStackData: TechGroup[] = [
  {
    category: 'Frontend',
    items: [
      {
        name: 'React',
        color: '#61dafb',
        icon: 'simple',
        simpleIcon: SiReact,
        description: 'Components behind every booking and checkout screen.'
      },
      {
        name: 'Vite',
        color: '#9b6bff',
        icon: 'simple',
        simpleIcon: SiVite,
        description: 'Fast dev server and builds for React projects.'
      },
      {
        name: 'Tailwind CSS',
        color: '#38bdf8',
        icon: 'simple',
        simpleIcon: SiTailwindcss,
        description: 'Utility styling, on v4 across current builds.'
      },
      {
        name: 'TypeScript',
        color: '#3178c6',
        icon: 'simple',
        simpleIcon: SiTypescript,
        description: 'Strict types across the codebase.'
      }
    ]
  },
  {
    category: 'Backend and Data',
    items: [
      {
        name: 'Supabase',
        color: '#3ecf8e',
        icon: 'simple',
        simpleIcon: SiSupabase,
        description: 'Database, auth, and RPC behind the booking systems.'
      },
      {
        name: 'Node.js',
        color: '#5fa04e',
        icon: 'simple',
        simpleIcon: SiNodedotjs,
        description: 'Runtime for tooling and server-side scripts.'
      },
      {
        name: 'PostgreSQL',
        color: '#4f86c6',
        icon: 'simple',
        simpleIcon: SiPostgresql,
        description: 'The relational database under Supabase.'
      }
    ]
  },
  {
    category: 'Workflow',
    items: [
      {
        name: 'GitHub',
        color: 'var(--ink)',
        icon: 'simple',
        simpleIcon: SiGithub,
        description: 'Version control and code hosting.'
      },
      {
        name: 'Vercel',
        color: 'var(--ink)',
        icon: 'simple',
        simpleIcon: SiVercel,
        description: 'Where the sites get deployed.'
      },
      {
        name: 'Codex',
        color: '#7c6cff',
        icon: 'lucide',
        lucideIcon: SquareTerminal,
        description: 'AI agent for code review, small refactors, and test runs.'
      }
    ]
  }
]

export interface RecognitionItem {
  name: string
  color: string
  simpleIcon?: React.ComponentType<{ size?: number | string; className?: string }>
  description: string
}

export const recognitionData: RecognitionItem[] = [
  {
    name: 'freeCodeCamp',
    color: '#f1be32',
    simpleIcon: SiFreecodecamp,
    description: 'Free, project-based coding curriculum.'
  },
  {
    name: 'Cisco',
    color: '#049fd9',
    simpleIcon: SiCisco,
    description: 'Networking fundamentals and routing.'
  },
  {
    name: 'IBM',
    color: '#4f7dff',
    simpleIcon: undefined,
    description: 'Enterprise technology and cloud skills.'
  }
]

export type TechLevel = 'daily' | 'regular' | 'learning'

export interface TechPageItem extends TechItem {
  level: TechLevel
  usedFor?: string
  projects?: string[]
  url?: string
}

export interface TechPageGroup {
  id: string
  category: string
  blurb?: string
  items: TechPageItem[]
}

function fromHome(name: string, extra: Omit<TechPageItem, keyof TechItem>): TechPageItem {
  const item = techStackData.flatMap((group) => group.items).find((candidate) => candidate.name === name)
  if (!item) throw new Error(`Tech stack item "${name}" was not found in techStackData`)
  return { ...item, ...extra }
}

// Add another tool by appending one object to a group's items array.
// Use fromHome(...) for a tool already shown on the portfolio home section.
export const techStackPageData: TechPageGroup[] = [
  {
    id: 'frontend',
    category: 'Frontend',
    blurb: 'Interfaces and motion for responsive booking and e-commerce experiences.',
    items: [
      fromHome('React', { level: 'daily', usedFor: 'Building component-based booking, checkout, and portfolio interfaces.', projects: ['krib', 'premier', 'yuhrum'], url: 'https://react.dev' }),
      fromHome('Vite', { level: 'daily', usedFor: 'Running local development and producing optimized production builds.', projects: ['krib'], url: 'https://vite.dev' }),
      fromHome('Tailwind CSS', { level: 'daily', usedFor: 'Building responsive layouts and reusable UI styles.', url: 'https://tailwindcss.com' }),
      fromHome('TypeScript', { level: 'daily', usedFor: 'Typing application data, components, and build-time logic.', projects: ['premier'], url: 'https://www.typescriptlang.org' }),
      { name: 'Framer Motion', color: '#b8a4ff', icon: 'simple', simpleIcon: SiFramer, description: 'Declarative motion and layout animations for React interfaces.', level: 'daily', usedFor: 'Adding transitions and entrance motion to interactive sections.', url: 'https://motion.dev' },
      { name: 'GSAP', color: '#88ce02', icon: 'simple', simpleIcon: SiGreensock, description: 'Timeline-based animation for coordinated browser motion.', level: 'daily', usedFor: 'Creating precise sequences for portfolio interactions.', url: 'https://gsap.com' },
      { name: 'Lenis', color: '#f0eee8', icon: 'lucide', lucideIcon: Wand2, description: 'Smooth, controllable in-page scrolling.', level: 'daily', usedFor: 'Smoothing section navigation and long-page movement.', url: 'https://lenis.darkroom.engineering' },
      { name: 'Lucide React', color: '#f97316', icon: 'lucide', lucideIcon: Layers, description: 'A consistent set of React-native interface icons.', level: 'daily', usedFor: 'Providing lightweight interface icons throughout the portfolio.', url: 'https://lucide.dev' },
    ],
  },
  {
    id: 'backend-data',
    category: 'Backend and Data',
    blurb: 'Data, authentication, runtime tools, and project integrations.',
    items: [
      fromHome('Supabase', { level: 'daily', usedFor: 'Using PostgreSQL-backed tables, auth, and RPC functions for booking and commerce flows.', projects: ['krib', 'premier'], url: 'https://supabase.com' }),
      fromHome('Node.js', { level: 'daily', usedFor: 'Running scripts and server-side tooling for web projects.', url: 'https://nodejs.org' }),
      fromHome('PostgreSQL', { level: 'daily', usedFor: 'Modeling relational data behind Supabase-backed applications.', projects: ['krib', 'premier'], url: 'https://www.postgresql.org' }),
      { name: 'Semaphore', color: '#ef3340', icon: 'lucide', lucideIcon: MessageSquareText, description: 'SMS delivery service used in hospitality booking workflows.', level: 'regular', usedFor: 'Sending booking updates and text notifications for reservation systems.', projects: ['krib'], url: 'https://semaphore.co' },
      { name: 'Laravel', color: '#ff2d20', icon: 'simple', simpleIcon: SiLaravel, description: 'A PHP framework for structured server-side applications.', level: 'learning', usedFor: 'Building school projects with routing, controllers, and database-backed features.', url: 'https://laravel.com' },
    ],
  },
  {
    id: 'mobile-development',
    category: 'Mobile Development',
    blurb: 'Cross-platform mobile application development and Dart-based experiences.',
    items: [
      { name: 'Flutter', color: '#02569B', icon: 'simple', simpleIcon: SiFlutter, description: 'Cross-platform UI framework for building mobile applications.', level: 'learning', url: 'https://flutter.dev' },
      { name: 'Dart', color: '#0175C2', icon: 'simple', simpleIcon: SiDart, description: 'Programming language used to develop Flutter applications.', level: 'learning', url: 'https://dart.dev' },
    ],
  },
  {
    id: 'workflow-ai',
    category: 'Workflow and AI',
    blurb: 'Design, research, deployment, source control, and AI-assisted development.',
    items: [
      fromHome('GitHub', { level: 'daily', usedFor: 'Tracking source changes and hosting project repositories.', url: 'https://github.com' }),
      fromHome('Vercel', { level: 'daily', usedFor: 'Deploying portfolio, booking, and e-commerce web projects.', projects: ['krib', 'premier', 'yuhrum'], url: 'https://vercel.com' }),
      fromHome('Codex', { level: 'daily', usedFor: 'Reviewing code, making small refactors, and running focused test checks.', url: 'https://openai.com/codex' }),
      { name: 'Figma', color: '#F24E1E', icon: 'simple', simpleIcon: SiFigma, description: 'Interface design, wireframing, and interactive prototyping.', level: 'regular', usedFor: 'Designing interfaces, wireframes, and interactive prototypes.', url: 'https://www.figma.com' },
      { name: 'Pinterest', color: '#E60023', icon: 'simple', simpleIcon: SiPinterest, description: 'Visual research, creative inspiration, and design reference discovery.', level: 'regular', usedFor: 'Finding visual references and inspiration during design research.', url: 'https://www.pinterest.com' },
    ],
  },
  {
    id: 'networking-tools',
    category: 'Networking and Tools',
    blurb: 'Lab tools for networking coursework and API investigation.',
    items: [
      { name: 'Cisco Packet Tracer', color: '#049fd9', icon: 'simple', simpleIcon: SiCisco, description: 'A network simulation environment for routing and topology labs.', level: 'regular', usedFor: 'Studying multi-subnet routing and network design in coursework labs.', url: 'https://www.netacad.com/courses/packet-tracer' },
      { name: 'Wireshark', color: '#1679a7', icon: 'simple', simpleIcon: SiWireshark, description: 'A packet analyzer for inspecting captured network traffic.', level: 'regular', usedFor: 'Reviewing packet captures and protocol traffic in coursework labs.', url: 'https://www.wireshark.org' },
      { name: 'Hoppscotch', color: '#10b981', icon: 'simple', simpleIcon: SiHoppscotch, description: 'An API request tool for developing and testing endpoints.', level: 'regular', usedFor: 'Sending API requests and checking responses during development labs.', url: 'https://hoppscotch.io' },
    ],
  },
]

export function slugifyToolName(name: string): string {
  return name.toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

export function validateTechPageData() {
  const names = new Set<string>()
  const projectIds = new Set(projects.map((project) => project.id))

  for (const group of techStackPageData) {
    for (const item of group.items) {
      if (names.has(item.name)) throw new Error(`Duplicate tech stack page item: "${item.name}"`)
      names.add(item.name)
      if (item.url && !/^https:\/\//.test(item.url)) {
        throw new Error(`Tech stack item "${item.name}" has a non-HTTPS URL`)
      }
      for (const projectId of item.projects ?? []) {
        if (!projectIds.has(projectId)) {
          throw new Error(`Tech stack item "${item.name}" references unknown project "${projectId}"`)
        }
      }
    }
  }

  const slugs = new Set<string>()
  for (const item of techStackPageData.flatMap((group) => group.items)) {
    const slug = slugifyToolName(item.name)
    if (!slug) throw new Error(`Tech stack item "${item.name}" has an empty URL slug`)
    if (slugs.has(slug)) throw new Error(`Duplicate tech stack page slug: "${slug}"`)
    slugs.add(slug)
  }
}

if (import.meta.env.DEV) validateTechPageData()