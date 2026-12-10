import type { ComponentType } from 'react'
import { Facebook, Github, Linkedin, Mail } from 'lucide-react'

export interface SocialItem {
  id: 'github' | 'linkedin' | 'facebook' | 'email'
  label: string
  href: string
  icon: ComponentType<{ size?: number | string; className?: string; 'aria-hidden'?: boolean }>
}

export const socialsData: SocialItem[] = [
  {
    id: 'github',
    label: 'GitHub',
    href: '',
    icon: Github,
  },
  {
    id: 'linkedin',
    label: 'LinkedIn',
    href: '',
    icon: Linkedin,
  },
  {
    id: 'facebook',
    label: 'Facebook',
    href: '',
    icon: Facebook,
  },
  {
    id: 'email',
    label: 'Email',
    href: '',
    icon: Mail,
  },
]