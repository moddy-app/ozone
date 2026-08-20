import { NextRequest } from 'next/server'

import { rejectCrossSite } from '@/lib/serverProxySecurity'

const SNAPSHOT_API_URL = process.env.SNAPSHOT_API_URL
const SNAPSHOT_AUTH_HEADER = process.env.SNAPSHOT_AUTH_HEADER

export async function GET(request: NextRequest) {
  const crossSite = rejectCrossSite(request)
  if (crossSite) return crossSite

  if (!SNAPSHOT_API_URL) {
    return Response.json({ error: 'Snapshot service is not configured' }, { status: 501 })
  }
  const searchParams = request.nextUrl.searchParams
  const uri = searchParams.get('uri')

  if (!uri || uri.length > 2048 || !/^at:\/\/[^/\s]+\/[^/\s]+\/[^/\s]+$/.test(uri)) {
    return Response.json(
      { error: 'Missing required query parameter: uri' },
      { status: 400 },
    )
  }

  try {
    const snapshotUrl = new URL('/get-snapshot', SNAPSHOT_API_URL)
    snapshotUrl.searchParams.set('uri', uri)

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    }
    if (SNAPSHOT_AUTH_HEADER) {
      headers['Authorization'] = SNAPSHOT_AUTH_HEADER
    }

    const response = await fetch(snapshotUrl.toString(), {
      method: 'GET',
      headers,
      cache: 'no-store',
      signal: AbortSignal.timeout(15_000),
    })

    if (!response.ok) {
      const errorData = await response
        .json()
        .catch(() => ({ error: 'Unknown error' }))
      return Response.json(errorData, { status: response.status })
    }

    const data = await response.json()
    return Response.json(data, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    console.error('Error fetching snapshot:', error)
    return Response.json({ error: 'Internal server error' }, { status: 500 })
  }
}
