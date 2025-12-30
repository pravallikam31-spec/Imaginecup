import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getAllSessions } from '../services/metrics'
import { getCurrentUserRole, logout } from '../services/auth'
import { db, type User } from '../lib/schemas'
import { getPendingDoctors, syncDoctorsFromUsers, updateDoctorVerification, type DoctorProfile } from '../services/doctorVerification'
import { assignChildToDoctor, getChildrenWithAssignments, getVerifiedDoctors, type ChildWithAssignment } from '../services/childAssignments'

export default function AdminDashboard() {
  const navigate = useNavigate()
  const sessions = getAllSessions()
  const [pendingDoctors, setPendingDoctors] = useState<DoctorProfile[]>([])
  const [verifiedDoctors, setVerifiedDoctors] = useState<User[]>([])
  const [children, setChildren] = useState<ChildWithAssignment[]>([])
  const [selectedDoctorId, setSelectedDoctorId] = useState('')
  const [selectedChildId, setSelectedChildId] = useState('')
  const [assignMessage, setAssignMessage] = useState('')
  useEffect(() => {
    const role = getCurrentUserRole()
    if (!role) {
      navigate('/login')
      return
    }
    if (role !== 'ADMIN') {
      navigate('/dashboard')
    }
  }, [navigate])
  useEffect(() => {
    const synced = syncDoctorsFromUsers(db.getUsersByRole('DOCTOR'))
    setPendingDoctors((getPendingDoctors().length ? getPendingDoctors() : synced.filter(d => !d.isVerified)))
    setVerifiedDoctors(getVerifiedDoctors())
    setChildren(getChildrenWithAssignments())
  }, [])
  const totalSessions = sessions.length
  const avgFollow = totalSessions ? Math.round(sessions.reduce((a, s) => a + s.followAccuracy, 0) / totalSessions) : 0
  const totalBlinks = sessions.reduce((a, s) => a + s.blinkCount, 0)
  const focusSeconds = sessions.reduce((a, s) => a + s.focusHoldSeconds, 0)

  const handleApprove = (email: string) => {
    updateDoctorVerification(email, true)
    const doctorUser = db.getUsersByRole('DOCTOR').find(d => d.email === email)
    if (doctorUser) {
      db.updateUser(doctorUser._id, { ...doctorUser, is_verified: true, isVerified: true })
    }
    setPendingDoctors(prev => prev.filter(doc => doc.email !== email))
    setVerifiedDoctors(getVerifiedDoctors())
  }

  const handleReject = (email: string) => {
    updateDoctorVerification(email, false)
    setPendingDoctors(prev => prev.map(doc => (doc.email === email ? { ...doc, isVerified: false } : doc)))
  }

  const handleAssign = () => {
    if (!selectedDoctorId || !selectedChildId) return
    assignChildToDoctor(selectedChildId, selectedDoctorId)
    setChildren(getChildrenWithAssignments())
    setAssignMessage('Child assigned successfully')
    setTimeout(() => setAssignMessage(''), 2000)
  }

  return (
    <div className="min-h-screen relative">
      {/* Background SVG */}
      <div className="fixed inset-0 z-0">
        <img 
          src="/src/assets/background of admin portal.svg" 
          alt="" 
          className="w-full h-full object-cover"
        />
      </div>
      <div className="relative z-10 p-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-5xl font-bold text-gray-900" style={{ textShadow: '2px 2px 4px rgba(0,0,0,0.3)' }}>Admin Dashboard</h1>
        <button
          onClick={() => { if (window.confirm('Logout from Admin?')) { logout(); navigate('/login') } }}
          className="px-4 py-2 bg-ayur-gold/20 hover:bg-ayur-gold/40 text-ayur-slate rounded-lg transition-colors duration-300 font-semibold"
        >
          Logout
        </button>
      </div>
      <p className="text-sm text-gray-800 mb-6 font-semibold drop-shadow-md bg-white/70 backdrop-blur-sm p-3 rounded-lg inline-block">Usage metrics for the demo (aggregated).</p>

      <div className="p-4 border rounded bg-white/90 backdrop-blur-sm shadow-lg mb-6">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xl font-semibold">Assign Children to Doctors</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
          <div>
            <label className="text-xs text-slate-700 block mb-1">Verified Doctor</label>
            <select
              value={selectedDoctorId}
              onChange={e => setSelectedDoctorId(e.target.value)}
              className="w-full border rounded-lg px-3 py-2 bg-white"
            >
              <option value="">Select doctor</option>
              {verifiedDoctors.map(doc => (
                <option key={doc._id} value={doc._id}>{doc.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-slate-700 block mb-1">Child</label>
            <select
              value={selectedChildId}
              onChange={e => setSelectedChildId(e.target.value)}
              className="w-full border rounded-lg px-3 py-2 bg-white"
            >
              <option value="">Select child</option>
              {children.map(child => (
                <option key={child._id} value={child._id}>{child.name}{child.assignedDoctorId ? ' (assigned)' : ''}</option>
              ))}
            </select>
          </div>
          <button
            onClick={handleAssign}
            className="px-4 py-2 rounded-lg bg-slate-900 text-white font-semibold hover:bg-slate-800"
          >
            Assign
          </button>
        </div>
        {assignMessage && <div className="text-sm text-emerald-700 mt-2">{assignMessage}</div>}
      </div>

      <div className="p-4 border rounded bg-white/90 backdrop-blur-sm shadow-lg mb-6">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xl font-semibold">Doctor Verification Requests</h2>
        </div>
        {pendingDoctors.length === 0 ? (
          <div className="text-sm text-slate-700">No pending verification requests.</div>
        ) : (
          <div className="space-y-3">
            {pendingDoctors.map(doc => (
              <div key={doc.email} className="p-3 border rounded-lg bg-white/80 flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                <div>
                  <div className="font-semibold text-slate-900">{doc.name}</div>
                  <div className="text-xs text-slate-700">Medical License: {doc.medicalLicenseNumber || 'Not provided'}</div>
                  {doc.certificateUrl && doc.certificateUrl.startsWith('http') ? (
                    <a href={doc.certificateUrl} target="_blank" rel="noreferrer" className="text-xs text-blue-700 underline">Certificate</a>
                  ) : (
                    <div className="text-xs text-slate-600">Certificate: {doc.certificateUrl || 'Not provided'}</div>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleApprove(doc.email)}
                    className="px-3 py-2 rounded-md bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700"
                  >
                    Approve
                  </button>
                  <button
                    onClick={() => handleReject(doc.email)}
                    className="px-3 py-2 rounded-md bg-amber-200 text-amber-900 text-sm font-semibold hover:bg-amber-300"
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="p-4 border rounded bg-white/90 backdrop-blur-sm shadow-lg">
          <div className="text-xs text-gray-500">Total Sessions</div>
          <div className="text-2xl font-semibold">{totalSessions}</div>
        </div>
        <div className="p-4 border rounded bg-white/90 backdrop-blur-sm shadow-lg">
          <div className="text-xs text-gray-500">Avg Follow Accuracy</div>
          <div className="text-2xl font-semibold">{avgFollow}%</div>
        </div>
        <div className="p-4 border rounded bg-white/90 backdrop-blur-sm shadow-lg">
          <div className="text-xs text-gray-500">Total Focus (sec)</div>
          <div className="text-2xl font-semibold">{focusSeconds}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {sessions.length === 0 && (
          <div className="p-4 border rounded bg-white/90 backdrop-blur-sm font-semibold">No sessions yet.</div>
        )}
        {sessions.map(s => (
          <div key={s.id} className="p-4 border rounded bg-white/90 backdrop-blur-sm shadow-lg">
            <div className="font-semibold">Session {s.id.slice(0,6)}</div>
            <div className="text-xs text-gray-500">Started: {new Date(s.startedAt).toLocaleString()}</div>
            {s.endedAt && (
              <div className="text-xs text-gray-500">Ended: {new Date(s.endedAt).toLocaleString()}</div>
            )}
            <div className="mt-2">
              <div>Follow Accuracy: {s.followAccuracy}%</div>
              <div>Blinks: {s.blinkCount}</div>
              <div>Focus Hold (sec): {s.focusHoldSeconds}</div>
            </div>
          </div>
        ))}
      </div>
      </div>
    </div>
  )
}
