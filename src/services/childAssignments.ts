import { db, type User } from '../lib/schemas'
import { syncDoctorsFromUsers } from './doctorVerification'

export type ChildWithAssignment = User & { assignedDoctorId: string | null }

const STORAGE_KEY = 'childAssignments'

type AssignmentMap = Record<string, string>

function readAssignments(): AssignmentMap {
  const raw = localStorage.getItem(STORAGE_KEY)
  if (!raw) return {}
  try {
    const parsed = JSON.parse(raw) as AssignmentMap
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

function writeAssignments(map: AssignmentMap): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(map))
}

export function assignChildToDoctor(childId: string, doctorId: string): void {
  const map = readAssignments()
  map[childId] = doctorId
  writeAssignments(map)
  const child = db.getUser(childId)
  if (child) {
    db.updateUser(childId, { ...child, assignedDoctorId: doctorId, assigned_doctor_id: doctorId })
  }
}

export function getChildrenWithAssignments(): ChildWithAssignment[] {
  const assignments = readAssignments()
  const children = db.getUsersByRole('CHILD')
  return children.map(child => ({
    ...child,
    assignedDoctorId: assignments[child._id] ?? (child as any).assignedDoctorId ?? (child as any).assigned_doctor_id ?? null,
  }))
}

export function getChildrenForDoctor(doctorId: string): ChildWithAssignment[] {
  return getChildrenWithAssignments().filter(child => child.assignedDoctorId === doctorId)
}

export function getVerifiedDoctors(): User[] {
  const doctors = db.getUsersByRole('DOCTOR')
  const profiles = syncDoctorsFromUsers(doctors)
  return doctors.filter(doc => {
    const profile = profiles.find(p => p.email === doc.email)
    const verified = profile ? profile.isVerified : (doc as any).isVerified ?? doc.is_verified ?? false
    return verified
  })
}
