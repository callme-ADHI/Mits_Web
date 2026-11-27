import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

// Edge-compatible JWT verification using the standard Web Crypto API.
// JWT_SECRET is read directly here (not from lib/env) because middleware
// runs in the Edge runtime. If the secret is missing, we treat all
// sessions as invalid (fail closed) rather than throwing.
interface VerifyResult {
  valid: boolean
  mustChangePassword?: boolean
}

async function verifyJwt(
  token: string,
  secret: string | undefined,
  orgId: string | undefined
): Promise<VerifyResult> {
  if (!secret || secret.length < 32) return { valid: false }
  if (!orgId) return { valid: false }
  try {
    const parts = token.split('.')
    if (parts.length !== 3) return { valid: false }
    const [headerB64, payloadB64, signatureB64] = parts

    const payload = JSON.parse(
      atob(payloadB64.replace(/-/g, '+').replace(/_/g, '/'))
    )
    if (payload.exp && Date.now() >= payload.exp * 1000) return { valid: false }
    // Enforce org claim
    if (payload.orgId !== orgId) return { valid: false }

    const encoder = new TextEncoder()
    const data = encoder.encode(`${headerB64}.${payloadB64}`)

    const binarySig = atob(signatureB64.replace(/-/g, '+').replace(/_/g, '/'))
    const sigBytes = new Uint8Array(binarySig.length)
    for (let i = 0; i < binarySig.length; i++) {
      sigBytes[i] = binarySig.charCodeAt(i)
    }

    const key = await crypto.subtle.importKey(
      'raw',
      encoder.encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['verify']
    )

    const isValid = await crypto.subtle.verify('HMAC', key, sigBytes, data)
    if (!isValid) return { valid: false }
    return { valid: true, mustChangePassword: !!payload.mustChangePassword }
  } catch {
    return { valid: false }
  }
}

export async function middleware(req: NextRequest) {
  const token = req.cookies.get('mits_session')?.value
  const secret = process.env.JWT_SECRET
  const orgId = process.env.ORGANIZATION_ID

  const isApi = req.nextUrl.pathname.startsWith('/api/')

  if (!token) {
    if (isApi) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    return NextResponse.redirect(new URL('/login', req.url))
  }

  const result = await verifyJwt(token, secret, orgId)
  if (!result.valid) {
    if (isApi) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    return NextResponse.redirect(new URL('/login', req.url))
  }

  if (result.mustChangePassword) {
    const pathname = req.nextUrl.pathname
    const isSettings = pathname === '/settings' || pathname.startsWith('/settings/')
    const isAllowedApi =
      pathname === '/api/auth/change-password' ||
      pathname === '/api/auth/logout'

    if (!isSettings && !isAllowedApi) {
      if (isApi) {
        return NextResponse.json(
          { error: 'Password change required' },
          { status: 403 }
        )
      }
      return NextResponse.redirect(new URL('/settings', req.url))
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!login|api/auth/login|_next/static|_next/image|favicon.ico).*)'],
}
