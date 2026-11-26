import { NextResponse } from 'next/server'
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import { prisma } from '@/lib/prisma'
import { JWT_SECRET } from '@/lib/env'
import { checkRateLimit, getClientIp } from '@/lib/rateLimit'

// A fixed dummy hash used when the admin is not found, to keep timing constant
const DUMMY_HASH = '$2b$10$3PD9cJ4QfEWtJdD4PXi0/.JWUQJ9g/s/1JAx.UJFEkBIDKiMAnMla'

export async function POST(req: Request) {
  const ip = getClientIp(req)
  if (!checkRateLimit(ip)) {
    return NextResponse.json(
      { error: 'Too many attempts. Please try again later.' },
      { status: 429 }
    )
  }

  let body: { email?: string; password?: string }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const email = body.email?.trim().toLowerCase() ?? ''
  const password = body.password ?? ''

  const admin = await prisma.superAdmin.findFirst({
    where: { email: { equals: email, mode: 'insensitive' } },
  })

  // Always run bcrypt.compare to prevent timing-based user enumeration
  const hashToCheck = admin?.passwordHash ?? DUMMY_HASH
  const valid = await bcrypt.compare(password, hashToCheck)

  if (!valid || !admin) return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 })

  const token = jwt.sign({ adminId: admin.id }, JWT_SECRET, { expiresIn: '8h' })

  const response = NextResponse.json({ name: admin.name })
  response.cookies.set('mits_superadmin_session', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 60 * 8,
    path: '/',
  })
  return response
}
