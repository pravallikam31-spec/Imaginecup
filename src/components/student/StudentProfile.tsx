import { useEffect, useMemo, useState, type ChangeEvent } from 'react'
import jsPDF from 'jspdf'
import type { User } from '../../lib/schemas'
import { getChildAnalytics } from '../../services/analytics'

export type StudentProfileProps = {
  child: User
  assignedDoctorName?: string
  assignedDoctorSpecialization?: string
  hasDoctor: boolean
}

export default function StudentProfile({ child, assignedDoctorName, assignedDoctorSpecialization, hasDoctor }: StudentProfileProps) {
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null)
  const [showReports, setShowReports] = useState(false)
  const analytics = useMemo(() => getChildAnalytics(child._id), [child._id])

  useEffect(() => {
    const stored = localStorage.getItem(getAvatarKey(child._id))
    if (stored) setAvatarUrl(stored)
  }, [child._id])

  const diagnosis = useMemo(() => {
    if (child.disabilities?.includes('AUTISM')) return 'Autism'
    if (child.disabilities?.includes('ADHD')) return 'ADHD'
    return 'General'
  }, [child.disabilities])

  const progressSummary = useMemo(() => {
    if (child.progression) {
      const { mirror_game_level, hidden_herb_level, lions_breath_level, social_detective_level } = child.progression
      return `Current Levels — Mirror: ${mirror_game_level ?? 1}, Hidden Herb: ${hidden_herb_level ?? 1}, Lion's Breath: ${lions_breath_level ?? 1}, Social Detective: ${social_detective_level ?? 1}`
    }
    return 'Progress updates will appear as you play more sessions.'
  }, [child.progression])

  const statusLabel = hasDoctor ? 'Under Care' : 'Not Assigned'
  const doctorLine = hasDoctor ? (assignedDoctorName || 'Doctor') : 'Doctor will be assigned soon'

  const handleUpload = (evt: ChangeEvent<HTMLInputElement>) => {
    const file = evt.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      alert('Please upload an image file (JPG or PNG).')
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      const result = reader.result as string
      setAvatarUrl(result)
      localStorage.setItem(getAvatarKey(child._id), result)
    }
    reader.readAsDataURL(file)
  }

  const handleViewReports = () => setShowReports(true)

  const handleDownloadReport = () => {
    const pdf = new jsPDF()
    const margin = 14
    const today = new Date()
    const dateLabel = today.toLocaleDateString()

    pdf.setFontSize(18)
    pdf.text('Nayantara Student Report', margin, 20)

    pdf.setFontSize(12)
    pdf.text(`Child: ${child.name}`, margin, 32)
    pdf.text(`Child ID: ${child._id}`, margin, 38)
    pdf.text(`Age: ${child.age ?? '—'}`, margin, 44)
    pdf.text(`Diagnosis Category: ${diagnosis}`, margin, 50)
    pdf.text(`Doctor: ${doctorLine}`, margin, 56)
    if (assignedDoctorSpecialization) {
      pdf.text(`Doctor Specialization: ${assignedDoctorSpecialization}`, margin, 62)
    }
    pdf.text(`Report Date: ${dateLabel}`, margin, assignedDoctorSpecialization ? 68 : 62)

    const yStart = assignedDoctorSpecialization ? 76 : 70
    pdf.setFontSize(14)
    pdf.text('Progress Summary', margin, yStart)
    pdf.setFontSize(11)
    const progressLines = pdf.splitTextToSize(progressSummary, 180)
    pdf.text(progressLines, margin, yStart + 8)

    const statStart = yStart + 10 + progressLines.length * 6
    pdf.text(`Sessions: ${analytics.totalSessions}`, margin, statStart)
    pdf.text(`Avg Score: ${analytics.averageScore}`, margin, statStart + 6)
    pdf.text(`Avg Accuracy: ${analytics.averageAccuracy}%`, margin, statStart + 12)
    pdf.text(`Trend: ${analytics.trend}`, margin, statStart + 18)

    pdf.setFontSize(10)
    pdf.text('This report is for supportive insight, not a medical diagnosis.', margin, 280)

    const safeName = child.name.replace(/[^a-z0-9]+/gi, '_')
    const fileDate = today.toISOString().split('T')[0]
    pdf.save(`Nayantara_Report_${safeName}_${fileDate}.pdf`)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-slate-900">Profile</h2>
          <p className="text-sm text-slate-700">View-only details with friendly language.</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleViewReports}
            className="px-4 py-2 rounded-lg bg-white/80 border border-white/40 text-slate-900 shadow hover:bg-white"
          >
            View My Reports
          </button>
          <button
            onClick={handleDownloadReport}
            className="px-4 py-2 rounded-lg bg-slate-900 text-white shadow hover:bg-slate-800"
          >
            Download Latest Report (PDF)
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-4">
          <section className="p-5 rounded-2xl bg-white/80 backdrop-blur-md border border-white/30 shadow">
            <h3 className="text-xl font-semibold text-slate-900 mb-2 flex items-center gap-2">👤 Basic Info</h3>
            <div className="space-y-1 text-sm text-slate-800">
              <div><span className="font-semibold">Name:</span> {child.name}</div>
              <div><span className="font-semibold">Age:</span> {child.age ?? '—'}</div>
              <div><span className="font-semibold">Diagnosis:</span> {diagnosis}</div>
              <div><span className="font-semibold">Current Level:</span> {progressSummary}</div>
            </div>
          </section>

          <section className="p-5 rounded-2xl bg-white/80 backdrop-blur-md border border-white/30 shadow">
            <h3 className="text-xl font-semibold text-slate-900 mb-2 flex items-center gap-2">👩‍⚕️ Doctor Details</h3>
            <div className="space-y-1 text-sm text-slate-800">
              <div><span className="font-semibold">Assigned Doctor:</span> {doctorLine}</div>
              <div><span className="font-semibold">Specialization:</span> {assignedDoctorSpecialization || '—'}</div>
              <div><span className="font-semibold">Status:</span> {statusLabel}</div>
            </div>
          </section>

          {showReports && (
            <section className="p-5 rounded-2xl bg-white/80 backdrop-blur-md border border-white/30 shadow">
              <h3 className="text-xl font-semibold text-slate-900 mb-2 flex items-center gap-2">📊 Latest Snapshot</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm text-slate-800">
                <Stat label="Sessions" value={analytics.totalSessions.toString()} />
                <Stat label="Avg Score" value={`${analytics.averageScore}`} />
                <Stat label="Avg Accuracy" value={`${analytics.averageAccuracy}%`} />
                <Stat label="Trend" value={analytics.trend} />
              </div>
              <p className="mt-3 text-xs text-slate-600">Data is read-only and for supportive insight only.</p>
            </section>
          )}
        </div>

        <section className="p-5 rounded-2xl bg-white/80 backdrop-blur-md border border-white/30 shadow flex flex-col items-center text-center gap-3">
          <div className="w-28 h-28 rounded-full bg-slate-100 border border-white/60 overflow-hidden flex items-center justify-center shadow-inner">
            {avatarUrl ? (
              <img src={avatarUrl} alt="Profile" className="w-full h-full object-cover" />
            ) : (
              <span className="text-2xl text-slate-400">🙂</span>
            )}
          </div>
          <p className="text-sm text-slate-700">Keep your avatar friendly and fun.</p>
          <label className="px-4 py-2 rounded-lg bg-white/80 border border-white/40 text-slate-900 shadow hover:bg-white cursor-pointer">
            Upload Profile Picture
            <input
              type="file"
              accept="image/png, image/jpeg"
              onChange={handleUpload}
              className="hidden"
            />
          </label>
          <p className="text-[11px] text-slate-500">Stored locally on this device.</p>
        </section>
      </div>
    </div>
  )
}

function getAvatarKey(childId: string): string {
  return `profile_avatar_${childId}`
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="p-3 rounded-lg bg-white/80 border border-white/40 text-left">
      <div className="text-[11px] text-slate-600">{label}</div>
      <div className="text-lg font-semibold text-slate-900">{value}</div>
    </div>
  )
}
