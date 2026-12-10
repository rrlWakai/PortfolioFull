export interface Certificate {
  id: string
  title: string
  issuer: string
  issueDate?: string
  category?: string
  image?: string
  credentialId?: string
  credentialUrl?: string
  description?: string
}

export const certificates: Certificate[] = []
