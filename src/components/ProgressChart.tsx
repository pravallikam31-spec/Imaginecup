import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, BarChart, Bar } from 'recharts'

export type ProgressChartProps = {
  scoreSeries: Array<{ session: string; score: number; timestamp?: string }>
  weeklySessions: Array<{ week: string; sessions: number }>
}

export default function ProgressChart({ scoreSeries, weeklySessions }: ProgressChartProps) {
  const hasScore = scoreSeries.length > 0
  const hasWeekly = weeklySessions.length > 0

  return (
    <div className="space-y-6">
      <div className="p-4 rounded-2xl bg-white/80 backdrop-blur-md border border-white/30">
        <h4 className="text-md font-semibold text-slate-900 mb-3">Score over time</h4>
        {hasScore ? (
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={scoreSeries} margin={{ top: 10, right: 10, left: 0, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="session" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} domain={[0, 'dataMax + 10']} />
                <Tooltip />
                <Line type="monotone" dataKey="score" stroke="#0f172a" strokeWidth={2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="text-sm text-slate-700">No data yet.</div>
        )}
      </div>

      <div className="p-4 rounded-2xl bg-white/80 backdrop-blur-md border border-white/30">
        <h4 className="text-md font-semibold text-slate-900 mb-3">Sessions per week</h4>
        {hasWeekly ? (
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklySessions} margin={{ top: 10, right: 10, left: 0, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="week" tick={{ fontSize: 11 }} interval={0} angle={-20} textAnchor="end" height={50} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="sessions" fill="#0f766e" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="text-sm text-slate-700">No data yet.</div>
        )}
      </div>
    </div>
  )
}
