import { cookies } from 'next/headers'
import jwt from 'jsonwebtoken'
import { JWT_SECRET } from '@/lib/env'

export const COOKIE_NAME = 'dbview_session'

export interface DbViewSessionPayload {
  adminId: string
  email: string
}

export function signSession(adminId: string, email: string): string {
  return jwt.sign({ adminId, email }, JWT_SECRET, { expiresIn: '8h' })
}

export async function getSession(): Promise<DbViewSessionPayload | null> {
  const cookieStore = await cookies()
  const token = cookieStore.get(COOKIE_NAME)?.value
  if (!token) return null
  try {
    return jwt.verify(token, JWT_SECRET) as DbViewSessionPayload
  } catch {
    return null
  }
}

export async function requireSession(): Promise<DbViewSessionPayload | null> {
  return getSession()
}
