import { NextResponse } from 'next/server'
import { headers } from 'next/headers'
import { cookies } from 'next/headers'
import { jwtVerify } from 'jose'
import { auth } from './auth'
import { prisma } from './prisma'
import { evaluateApiLicenseGate } from './licensing/api-gate'
import { randomInt } from 'crypto'
import {
  isAbiyReception,
  isBerhanuReception,
  isBerhanuRestrictedBillingApi,
  isAbiyReceptionApiPath,
  isAbiyAdmin,
  isAbiyAdminApiPath,
  isRestrictedDoctor,
  isRestrictedDoctorApiPath,
  isRestrictedReception,
  isRestrictedReceptionApiPath,
} from './clinic-flags'

async function verifiedContext(candidate: any) {
  if (!process.env.SAAS_ENFORCEMENT || process.env.SAAS_ENFORCEMENT === 'disabled') {
    return { error: null, user: candidate, hospitalId: candidate.hospitalId }
  }
  const current = await prisma.user.findFirst({
    where: {
      id: candidate.id,
      hospitalId: candidate.hospitalId,
      isActive: true,
      hospital: { isActive: true },
    },
    include: { staff: true },
  })
  if (!current)
    return {
      error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }),
      user: null,
      hospitalId: null,
    }
  return {
    error: null,
    user: {
      ...candidate,
      role: current.role,
      staffId: current.staff?.id,
      isHospitalAdmin: current.isHospitalAdmin,
      isPlatformOwner: current.isPlatformOwner,
    },
    hospitalId: current.hospitalId,
  }
}

/**
 * Verify a mobile Bearer token (JWT signed with NEXTAUTH_SECRET via jose).
 * Returns the decoded user payload or null.
 */
async function verifyMobileToken(): Promise<any | null> {
  try {
    const headersList = await headers()
    const authHeader = headersList.get('authorization')
    const token = authHeader?.startsWith('Bearer ')
      ? authHeader.slice(7)
      : (await cookies()).get('dental_erp_access_token')?.value
    if (!token) return null
    const secret = new TextEncoder().encode(process.env.NEXTAUTH_SECRET!)
    const { payload } = await jwtVerify(token, secret, { algorithms: ['HS256'] })

    return {
      id: payload.sub,
      email: payload.email,
      name: payload.name,
      role: payload.role,
      staffId: payload.staffId,
      hospitalId: payload.hospitalId,
      isHospitalAdmin: payload.isHospitalAdmin,
      isPlatformOwner: payload.isPlatformOwner,
    }
  } catch {
    return null
  }
}

/**
 * Get authenticated user's hospital context for API routes.
 * Supports both NextAuth session cookies (web) and Bearer tokens (mobile).
 */
export async function getAuthenticatedHospital() {
  // Try NextAuth session first (web)
  const session = await auth()

  if (session?.user) {
    return verifiedContext(session.user)
  }

  // Fallback: try mobile Bearer token
  const mobileUser = await verifyMobileToken()
  if (mobileUser) {
    return verifiedContext(mobileUser)
  }

  return {
    error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }),
    user: null,
    hospitalId: null,
  }
}

/**
 * Check if the user has one of the required roles.
 * Returns a 403 response if not authorized.
 */
export function requireRole(userRole: string, allowedRoles: string[]) {
  if (!allowedRoles.includes(userRole)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
  return null
}

/**
 * Combined auth check: verifies authentication and role access.
 * Use in API route handlers for consistent auth + role checking.
 */
export async function requireAuthAndRole(
  allowedRoles?: string[],
  options: { enforceLicense?: boolean } = {}
) {
  const { error, user, hospitalId } = await getAuthenticatedHospital()

  if (error || !user || !hospitalId) {
    return {
      error: error || NextResponse.json({ error: 'Unauthorized' }, { status: 401 }),
      user: null,
      hospitalId: null,
      session: null,
    }
  }

  if (allowedRoles) {
    const roleError = requireRole(user.role, allowedRoles)
    if (roleError) {
      return { error: roleError, user: null, hospitalId: null, session: null }
    }
  }

  let limitedBilling = false
  if (user.role === 'RECEPTIONIST' || user.role === 'DOCTOR' || user.role === 'ADMIN') {
    // Some clinics limit a role to a few screens, so the other modules' APIs are closed to it too.
    const path = (await headers()).get('x-sunny-smile-request-path') || ''
    if (
      user.role === 'RECEPTIONIST' ||
      isRestrictedReceptionApiPath(path) ||
      isRestrictedDoctorApiPath(path) ||
      isAbiyReceptionApiPath(path) ||
      isAbiyAdminApiPath(path)
    ) {
      const clinic = await prisma.hospital.findUnique({
        where: { id: hospitalId },
        select: { name: true },
      })
      limitedBilling = isBerhanuReception(user.role, clinic?.name)
      const restricted =
        (limitedBilling && isBerhanuRestrictedBillingApi(path)) ||
        (isRestrictedReception(user.role, clinic?.name) && isRestrictedReceptionApiPath(path)) ||
        (isRestrictedDoctor(user.role, clinic?.name) && isRestrictedDoctorApiPath(path)) ||
        (isAbiyReception(user.role, clinic?.name) && isAbiyReceptionApiPath(path)) ||
        (isAbiyAdmin(user.role, clinic?.name) && isAbiyAdminApiPath(path))
      if (restricted)
        return {
          error: NextResponse.json({ error: 'Forbidden' }, { status: 403 }),
          user: null,
          hospitalId: null,
          session: null,
        }
    }
  }

  if (options.enforceLicense !== false) {
    const headersList = await headers()
    const decision = await evaluateApiLicenseGate(headersList.get('x-sunny-smile-request-method'))
    if (decision) {
      return {
        error: NextResponse.json(
          {
            error: 'License write restricted',
            code: 'LICENSE_WRITE_RESTRICTED',
            state: decision.state,
            reason: decision.reason,
          },
          { status: 423 }
        ),
        user: null,
        hospitalId: null,
        session: null,
      }
    }
  }

  return { error: null, user, hospitalId, session: { user }, limitedBilling }
}

/**
 * Plan limits configuration
 */
export const PLAN_LIMITS = {
  FREE: {
    patientLimit: 100,
    staffLimit: 3,
    storageLimitMb: 500,
  },
  PROFESSIONAL: {
    patientLimit: -1, // Unlimited
    staffLimit: -1,
    storageLimitMb: -1,
  },
  ENTERPRISE: {
    patientLimit: -1,
    staffLimit: -1,
    storageLimitMb: -1,
  },
  SELF_HOSTED: {
    patientLimit: -1,
    staffLimit: -1,
    storageLimitMb: -1,
  },
}

/**
 * Get hospital with plan limits
 */
export async function getHospitalWithLimits(hospitalId: string) {
  return prisma.hospital.findUnique({
    where: { id: hospitalId },
    select: {
      id: true,
      name: true,
      slug: true,
      plan: true,
      patientLimit: true,
      staffLimit: true,
      storageLimitMb: true,
      isActive: true,
      onboardingCompleted: true,
    },
  })
}

/**
 * Check if hospital has reached patient limit
 */
export async function checkPatientLimit(
  hospitalId: string
): Promise<{ allowed: boolean; current: number; max: number }> {
  const hospital = await getHospitalWithLimits(hospitalId)

  if (!hospital) {
    return { allowed: false, current: 0, max: 0 }
  }

  // -1 means unlimited
  if (hospital.patientLimit === -1) {
    return { allowed: true, current: 0, max: -1 }
  }

  const currentPatients = await prisma.patient.count({
    where: { hospitalId },
  })

  return {
    allowed: currentPatients < hospital.patientLimit,
    current: currentPatients,
    max: hospital.patientLimit,
  }
}

/**
 * Check if hospital has reached staff limit
 */
export async function checkStaffLimit(
  hospitalId: string
): Promise<{ allowed: boolean; current: number; max: number }> {
  const hospital = await getHospitalWithLimits(hospitalId)

  if (!hospital) {
    return { allowed: false, current: 0, max: 0 }
  }

  // -1 means unlimited
  if (hospital.staffLimit === -1) {
    return { allowed: true, current: 0, max: -1 }
  }

  const currentStaff = await prisma.user.count({
    where: { hospitalId, isActive: true },
  })

  return {
    allowed: currentStaff < hospital.staffLimit,
    current: currentStaff,
    max: hospital.staffLimit,
  }
}

/**
 * Generate a unique slug from hospital name
 */
export async function generateUniqueSlug(name: string): Promise<string> {
  const baseSlug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

  let slug = baseSlug
  let counter = 1

  while (await prisma.hospital.findUnique({ where: { slug } })) {
    slug = `${baseSlug}-${counter}`
    counter++
  }

  return slug
}

/**
 * Generate a random token for email verification or password reset
 */
export function generateToken(length = 32): string {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
  return Array.from({ length }, () => alphabet[randomInt(alphabet.length)]).join('')
}
