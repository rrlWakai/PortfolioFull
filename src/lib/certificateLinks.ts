export function getCredentialUrl(value?: string): string | null {
  if (!value) return null
  try {
    const url = new URL(value, window.location.href)
    if (url.protocol === 'http:' || url.protocol === 'https:') return url.toString()
  } catch {
    return null
  }
  return null
}
