import { isIP } from 'node:net'

import { NextRequest, NextResponse } from 'next/server'

const MAX_URL_LENGTH = 2048

export function rejectCrossSite(
  request: NextRequest,
): NextResponse<{ error: string }> | null {
  const origin = request.headers.get('origin')
  if (!origin) return null

  try {
    if (new URL(origin).host === request.nextUrl.host) return null
  } catch {
    // Invalid origins are rejected below.
  }
  return NextResponse.json({ error: 'Cross-site request rejected' }, { status: 403 })
}

export function isSafeRemoteImageUrl(value: string): boolean {
  if (value.length > MAX_URL_LENGTH) return false
  try {
    const url = new URL(value)
    if (url.protocol !== 'https:' || url.username || url.password) return false
    const host = url.hostname.toLowerCase().replace(/\.$/, '')
    if (
      host === 'localhost' ||
      host.endsWith('.localhost') ||
      host.endsWith('.local') ||
      host.endsWith('.internal')
    ) {
      return false
    }
    const ipVersion = isIP(host.replace(/^\[|\]$/g, ''))
    if (ipVersion) {
      // Public image URLs should use a hostname. Rejecting IP literals also
      // blocks loopback, link-local and cloud metadata destinations.
      return false
    }
    return true
  } catch {
    return false
  }
}

export function boundedInteger(
  value: string | null,
  min: number,
  max: number,
): string | null {
  if (value === null) return null
  if (!/^\d+$/.test(value)) return null
  const parsed = Number(value)
  return Number.isSafeInteger(parsed) && parsed >= min && parsed <= max
    ? String(parsed)
    : null
}
