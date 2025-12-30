import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getAllSessions } from '../services/metrics'
import { getCurrentUser, getCurrentUserRole, logout } from '../services/auth'
import { ensureDoctorProfile, type DoctorProfile } from '../services/doctorVerification'
import { getChildrenForDoctor, type ChildWithAssignment } from '../services/childAssignments'
import { getConversation, sendMessage, type Message } from '../services/messages'
import { getChildAnalytics } from '../services/analytics'
import ProgressChart from '../components/ProgressChart'
import html2canvas from 'html2canvas'
import jsPDF from 'jspdf'

export default function DoctorDashboard() {
  const navigate = useNavigate()
  const sessions = getAllSessions()
  const [doctorProfile, setDoctorProfile] = useState<DoctorProfile | null>(null)
  const [doctorId, setDoctorId] = useState('')
  const [patients, setPatients] = useState<ChildWithAssignment[]>([])
  const [selectedChildId, setSelectedChildId] = useState<string | null>(null)
  const [selectedChildName, setSelectedChildName] = useState('')
  const [chatChildId, setChatChildId] = useState<string | null>(null)
  const [chatMessages, setChatMessages] = useState<Message[]>([])
  const [chatInput, setChatInput] = useState('')
  useEffect(() => {
    const role = getCurrentUserRole()
    if (!role) {
      navigate('/login')
      return
    }
    if (role !== 'DOCTOR') {
      navigate('/dashboard')
    }
    const user = getCurrentUser()
    if (user) {
      setDoctorProfile(ensureDoctorProfile(user))
      setDoctorId(user._id)
      setPatients(getChildrenForDoctor(user._id))
    }
  }, [navigate])

  useEffect(() => {
    if (doctorId && chatChildId) {
      setChatMessages(getConversation(doctorId, chatChildId))
    }
  }, [doctorId, chatChildId])

  const isVerified = doctorProfile?.isVerified

  if (!doctorProfile) {
    return null
  }
  return (
    <div className="min-h-screen relative">
      {/* Background SVG */}
      <div className="fixed inset-0 z-[1]">
        <img 
          src="/src/assets/background of doctor portal.svg" 
          alt="" 
          className="w-full h-full object-cover"
        />
      </div>
      <div className="relative z-10 p-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <h1 className="text-5xl font-bold text-gray-900" style={{ textShadow: '2px 2px 4px rgba(0,0,0,0.3)' }}>Doctor Dashboard</h1>
          <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-extrabold border ${isVerified ? 'bg-emerald-100 text-emerald-800 border-emerald-300' : 'bg-amber-100 text-amber-800 border-amber-300'}`}>
            {isVerified ? '✅ Verified Clinical User' : '⏳ Pending Admin Review'}
          </span>
        </div>
        <button
          onClick={() => { if (window.confirm('Logout from Doctor?')) { logout(); navigate('/login') } }}
          className="px-4 py-2 bg-ayur-gold/20 hover:bg-ayur-gold/40 text-ayur-slate rounded-lg transition-colors duration-300 font-semibold"
        >
          Logout
        </button>
      </div>

      {!isVerified ? (
        <div className="p-6 rounded-2xl bg-white/80 backdrop-blur-md border border-white/40 shadow-[0_10px_40px_rgba(0,0,0,0.18)] max-w-2xl">
          <p className="text-lg font-semibold text-slate-900 flex items-center gap-2">
            <span role="img" aria-label="pending">🕒</span> Your account is pending Admin verification.
          </p>
          <p className="text-sm text-slate-700 mt-2">Access to patient metrics unlocks after approval.</p>
        </div>
      ) : (
        <>
          <p className="text-sm text-gray-800 mb-6 font-semibold drop-shadow-md bg-white/70 backdrop-blur-sm p-3 rounded-lg inline-block">Exploratory demo metrics (not medical diagnostics).</p>

          {selectedChildId ? (
            <div className="relative z-10 space-y-6">
              <button
                onClick={() => setSelectedChildId(null)}
                className="text-sm text-ayur-gold hover:underline font-semibold"
              >
                ← Back to Patients
              </button>
              <AnalyticsPanel
                childId={selectedChildId}
                childName={selectedChildName || patients.find(p => p._id === selectedChildId)?.name || 'Patient'}
                doctorName={doctorProfile?.name || 'Doctor'}
              />
            </div>
          ) : (
            <div className="relative z-10 grid grid-cols-1 lg:grid-cols-3 gap-8">
              <section className="lg:col-span-2">
                <h2 className="text-2xl font-extrabold text-white/90 bg-slate-900/60 backdrop-blur-md px-4 py-2 rounded-lg inline-block mb-4">Patients</h2>
                {patients.length === 0 ? (
                  <div className="p-4 rounded-2xl bg-white/80 backdrop-blur-md border border-white/30 font-semibold">No children assigned yet.</div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {patients.map(child => (
                      <button
                        key={child._id}
                        onClick={() => { setSelectedChildId(child._id); setSelectedChildName(child.name) }}
                        className="p-4 rounded-2xl bg-white/60 backdrop-blur-md border border-white/30 shadow-[0_8px_32px_0_rgba(0,0,0,0.3)] hover:bg-white/80 hover:shadow-[0_12px_40px_rgba(0,0,0,0.4)] transition-all text-left"
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-lg font-extrabold text-slate-900">{child.name}</p>
                            {child.age && <p className="text-xs text-slate-700">Age {child.age}</p>}
                          </div>
                          <span className="px-2 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700 border border-emerald-300">Assigned</span>
                        </div>
                        <div className="mt-4 space-y-2 text-xs text-slate-800">
                          <div>Email: {child.email}</div>
                          {child.disabilities && child.disabilities.length > 0 && <div>Needs: {child.disabilities.join(', ')}</div>}
                        </div>
                        <div className="mt-3 flex gap-2">
                          <button
                            type="button"
                            onClick={e => { e.stopPropagation(); setChatChildId(child._id); setSelectedChildId(null) }}
                            className="px-3 py-2 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800"
                          >
                            Messages
                          </button>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </section>

              <aside className="p-4 rounded-2xl bg-white/40 backdrop-blur-md border border-white/30 shadow-[0_8px_32px_0_rgba(0,0,0,0.25)]">
                <h3 className="text-xl font-extrabold text-slate-900 mb-2">How to Use</h3>
                <p className="text-sm text-slate-800 mb-4">Click on any patient card to view their progress overview, including session history and clinical insights.</p>
              </aside>
            </div>
          )}

          {chatChildId && (
            <div className="mt-8 grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 p-4 rounded-2xl bg-white/80 backdrop-blur-md border border-white/30">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h3 className="text-xl font-semibold text-slate-900">Messages</h3>
                    <p className="text-xs text-slate-700">Child channel</p>
                  </div>
                  <button onClick={() => setChatChildId(null)} className="text-sm text-ayur-gold hover:underline font-semibold">Close</button>
                </div>
                <div className="h-64 overflow-y-auto space-y-2 p-3 bg-white/70 rounded-lg border border-white/50">
                  {chatMessages.length === 0 ? (
                    <div className="text-sm text-slate-600">No messages yet.</div>
                  ) : (
                    chatMessages.map(msg => (
                      <div key={msg.id} className={`text-sm p-2 rounded-lg ${msg.senderRole === 'doctor' ? 'bg-emerald-100 text-emerald-900' : 'bg-slate-100 text-slate-900'}`}>
                        <div className="text-[11px] uppercase tracking-wide font-semibold">{msg.senderRole === 'doctor' ? 'Doctor' : 'Parent'}</div>
                        <div>{msg.content}</div>
                        <div className="text-[10px] text-slate-600 mt-1">{new Date(msg.timestamp).toLocaleString()}</div>
                      </div>
                    ))
                  )}
                </div>
                <div className="mt-3 flex gap-2">
                  <input
                    value={chatInput}
                    onChange={e => setChatInput(e.target.value)}
                    className="flex-1 border rounded-lg px-3 py-2"
                    placeholder="Type a message"
                  />
                  <button
                    onClick={() => {
                      if (!doctorId || !chatChildId || !chatInput.trim()) return
                      sendMessage({ senderRole: 'doctor', senderId: doctorId, receiverId: chatChildId, content: chatInput.trim() })
                      setChatMessages(getConversation(doctorId, chatChildId))
                      setChatInput('')
                    }}
                    className="px-4 py-2 rounded-lg bg-slate-900 text-white font-semibold hover:bg-slate-800"
                  >
                    Send
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}
      </div>
    </div>
  )
}

function AnalyticsPanel({ childId, childName, doctorName }: { childId: string; childName: string; doctorName: string }) {
  const analytics = getChildAnalytics(childId)
  const trendLabel = analytics.trend === 'up' ? 'Improving' : analytics.trend === 'down' ? 'Declining' : 'Stable'
  const trendColor = analytics.trend === 'up' ? 'bg-emerald-100 text-emerald-800 border-emerald-300' : analytics.trend === 'down' ? 'bg-amber-100 text-amber-800 border-amber-300' : 'bg-slate-100 text-slate-800 border-slate-300'
  const insightText =
    analytics.trend === 'up'
      ? 'Steady improvement across recent sessions. Continue current protocol.'
      : analytics.trend === 'down'
        ? 'Recent decline detected. Consider adjusting session pacing or difficulty.'
        : 'Performance stable. Maintain current regimen and monitor upcoming sessions.'

  const [isExporting, setIsExporting] = useState(false)
  const exportableRef = useRef<HTMLDivElement | null>(null)

  const handleDownloadPdf = async () => {
    if (!exportableRef.current) return
    setIsExporting(true)
    try {
      const canvas = await html2canvas(exportableRef.current, {
        scale: 2,
        backgroundColor: '#ffffff',
        useCORS: true,
      })

      const pdf = new jsPDF('p', 'mm', 'a4')
      const pageWidth = pdf.internal.pageSize.getWidth()
      const pageHeight = pdf.internal.pageSize.getHeight()
      const margin = 12

      const today = new Date()
      const dateLabel = today.toLocaleDateString()
      pdf.setFontSize(16)
      pdf.text(`Child: ${childName}`, margin, 18)
      pdf.setFontSize(11)
      pdf.text(`Child ID: ${childId}`, margin, 26)
      pdf.text(`Doctor: ${doctorName}`, margin, 34)
      pdf.text(`Report Date: ${dateLabel}`, margin, 42)

      pdf.setFontSize(13)
      pdf.text('Game Progress Summary', margin, 54)
      pdf.setFontSize(11)
      const summaryLines = [
        `Total Sessions: ${analytics.totalSessions}`,
        `Average Score: ${analytics.averageScore}`,
        `Average Accuracy: ${analytics.averageAccuracy}%`,
        `Trend: ${trendLabel}`,
      ]
      summaryLines.forEach((line, idx) => pdf.text(line, margin, 62 + idx * 6))

      const insightYStart = 62 + summaryLines.length * 6 + 6
      pdf.text('AI Insight:', margin, insightYStart)
      const wrappedInsight = pdf.splitTextToSize(insightText, pageWidth - margin * 2)
      pdf.text(wrappedInsight, margin, insightYStart + 6)
      let nextY = insightYStart + 6 + wrappedInsight.length * 6 + 6

      const imgWidth = pageWidth - margin * 2
      const imgHeight = (canvas.height * imgWidth) / canvas.width
      if (nextY + imgHeight > pageHeight - 18) {
        pdf.addPage()
        nextY = 20
      }
      const imgData = canvas.toDataURL('image/png')
      pdf.addImage(imgData, 'PNG', margin, nextY, imgWidth, imgHeight)

      pdf.setFontSize(9)
      pdf.text('This report is for supportive insight, not a medical diagnosis.', margin, pageHeight - 10)

      const safeChildName = childName.replace(/[^a-z0-9]+/gi, '_')
      const fileDate = today.toISOString().split('T')[0]
      pdf.save(`Nayantara_Report_${safeChildName}_${fileDate}.pdf`)
    } catch (error) {
      console.error('Failed to export PDF', error)
    } finally {
      setIsExporting(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-2xl font-bold text-slate-900">{childName} — Progress Analytics</h3>
          <p className="text-sm text-slate-700">Read-only clinical metrics</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleDownloadPdf}
            disabled={isExporting}
            className="px-3 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-60 disabled:cursor-not-allowed shadow"
          >
            {isExporting ? 'Preparing PDF…' : 'Download Report (PDF)'}
          </button>
          <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${trendColor}`}>{trendLabel}</span>
        </div>
      </div>

      <div ref={exportableRef} className="space-y-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <StatCard label="Sessions" value={analytics.totalSessions.toString()} />
          <StatCard label="Avg Score" value={`${analytics.averageScore}`} />
          <StatCard label="Avg Accuracy" value={`${analytics.averageAccuracy}%`} />
          <StatCard label="Trend" value={trendLabel} />
        </div>

        <ProgressChart scoreSeries={analytics.chartData} weeklySessions={analytics.weeklySessions} />

        <div className="p-4 rounded-2xl bg-white/60 backdrop-blur-md border border-white/30">
          <h4 className="text-md font-semibold text-slate-900 mb-2">AI Clinical Insight</h4>
          <p className="text-sm text-slate-800 leading-relaxed">
            {insightText}
          </p>
        </div>
      </div>
    </div>
  )
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="p-3 rounded-lg bg-white/80 backdrop-blur-md border border-white/30">
      <div className="text-xs text-slate-700">{label}</div>
      <div className="text-xl font-bold text-slate-900">{value}</div>
    </div>
  )
}
