import type { User } from '../lib/schemas'

export type DoctorProfile = {
  name: string
  email: string
  medicalLicenseNumber: string
  certificateUrl: string
  isVerified: boolean
}

const STORAGE_KEY = 'doctorProfiles'

function readProfiles(): DoctorProfile[] {
  const raw = localStorage.getItem(STORAGE_KEY)
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw) as DoctorProfile[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function writeProfiles(profiles: DoctorProfile[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(profiles))
}

export function ensureDoctorProfile(user: User): DoctorProfile {
  const profiles = readProfiles()
  const existing = profiles.find(p => p.email === user.email)
  if (existing) return existing

  const profile: DoctorProfile = {
    name: user.name || 'Doctor',
    email: user.email,
    medicalLicenseNumber: (user as any).medicalLicenseNumber || user.license_number || 'Pending license',
    certificateUrl: (user as any).certificateUrl || (user.verification_documents && user.verification_documents[0]) || 'Pending certificate',
    isVerified: (user as any).isVerified ?? user.is_verified ?? false,
  }

  profiles.push(profile)
  writeProfiles(profiles)
  return profile
}

export function getDoctorProfile(email: string): DoctorProfile | null {
  return readProfiles().find(p => p.email === email) || null
}

export function getPendingDoctors(): DoctorProfile[] {
  return readProfiles().filter(p => !p.isVerified)
}

export function updateDoctorVerification(email: string, isVerified: boolean): DoctorProfile | null {
  const profiles = readProfiles()
  let updated: DoctorProfile | null = null

  const next = profiles.map(profile => {
    if (profile.email === email) {
      updated = { ...profile, isVerified }
      return updated
    }
    return profile
  })

  if (updated) {
    writeProfiles(next)
  }

  return updated
}

export function syncDoctorsFromUsers(users: User[]): DoctorProfile[] {
  const existing = readProfiles()
  let mutated = false
  const merged = [...existing]

  users.forEach(user => {
    if (user.role !== 'DOCTOR') return
    const already = merged.find(p => p.email === user.email)
    if (already) return

    merged.push({
      name: user.name,
      email: user.email,
      medicalLicenseNumber: (user as any).medicalLicenseNumber || user.license_number || 'Pending license',
      certificateUrl: (user as any).certificateUrl || (user.verification_documents && user.verification_documents[0]) || 'Pending certificate',
      isVerified: (user as any).isVerified ?? user.is_verified ?? false,
    })
    mutated = true
  })

  if (mutated) {
    writeProfiles(merged)
  }

  return merged
}
