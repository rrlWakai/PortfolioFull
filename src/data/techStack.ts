import type { LucideIcon } from 'lucide-react'
import {
  SiReact, SiVite, SiTailwindcss, SiTypescript,
  SiSupabase, SiNodedotjs, SiPostgresql,
  SiGithub, SiVercel,
  SiFreecodecamp, SiCisco
} from 'react-icons/si'
import { SquareTerminal } from 'lucide-react'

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