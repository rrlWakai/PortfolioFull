import type { ComponentType } from 'react'
import { Facebook, Github, Instagram, Linkedin, Mail } from 'lucide-react'

export interface SocialItem {
  id: 'github' | 'linkedin' | 'facebook' | 'instagram' | 'email'
  label: string
  href: string
  icon: ComponentType<{ size?: number | string; className?: string; 'aria-hidden'?: boolean }>
  handle?: string
}

export const socialsData: SocialItem[] = [
  {
    id: 'github',
    label: 'GitHub',
    href: 'https://github.com/rrlWakai',
    icon: Github,
    handle: 'rrlWakai (Rhen-Rhen A. Lumbo)',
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
    href: 'https://www.facebook.com/rheennnnnnnnnnnnn/',
    icon: Facebook,
  },
  {
    id: 'instagram',
    label: 'Instagram',
    href: 'https://www.instagram.com/rhen_lumbo/',
    icon: Instagram,
    handle: '@rhen_lumbo',
  },
  {
    id: 'email',
    label: 'Email',
    href: 'mailto:lumborhenrhena@gmail.com',
    icon: Mail,
    handle: 'lumborhenrhena@gmail.com',
  },
]