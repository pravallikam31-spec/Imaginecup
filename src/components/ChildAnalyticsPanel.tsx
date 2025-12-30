import { getChildAnalytics } from '../services/analytics'

export default function ChildAnalyticsPanel({ childId, childName }: { childId: string; childName: string }) {
  const analytics = getChildAnalytics(childId)

  if (analytics.totalSessions === 0) {
    return (
      <div className="p-4 rounded-2xl bg-white/80 backdrop-blur-md border border-white/30">
        <h3 className="text-lg font-semibold text-slate-900 mb-2">{childName} — Progress</h3>
        <p className="text-sm text-slate-700">No sessions recorded yet.</p>
      </div>
    )
  }

  const trendEmoji = analytics.trend === 'up' ? '📈' : analytics.trend === 'down' ? '📉' : '➡️'

  return (
    <div className="space-y-4">
      <div className="p-4 rounded-2xl bg-white/80 backdrop-blur-md border border-white/30">
        <h3 className="text-lg font-semibold text-slate-900 mb-3">{childName} — Progress Overview</h3>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
          <div className="p-3 bg-slate-100 rounded-lg">
            <div className="text-xs text-slate-700">Sessions</div>
            <div className="text-2xl font-bold text-slate-900">{analytics.totalSessions}</div>
          </div>
          <div className="p-3 bg-blue-100 rounded-lg">
            <div className="text-xs text-slate-700">Avg Score</div>
            <div className="text-2xl font-bold text-blue-900">{analytics.averageScore}</div>
          </div>
          <div className="p-3 bg-emerald-100 rounded-lg">
            <div className="text-xs text-slate-700">Avg Accuracy</div>
            <div className="text-2xl font-bold text-emerald-900">{analytics.averageAccuracy}%</div>
          </div>
          <div className="p-3 bg-amber-100 rounded-lg">
            <div className="text-xs text-slate-700">Trend</div>
            <div className="text-2xl font-bold text-amber-900">{trendEmoji}</div>
          </div>
        </div>

        {analytics.improvementPercent !== 0 && (
          <div className="text-sm text-slate-700 px-3 py-2 bg-slate-50 rounded-lg">
            {analytics.improvementPercent > 0 ? (
              <>
                <strong>↑ Improvement:</strong> {analytics.improvementPercent}% vs. earlier sessions
              </>
            ) : (
              <>
                <strong>↓ Change:</strong> {Math.abs(analytics.improvementPercent)}% below earlier sessions
              </>
            )}
          </div>
        )}
      </div>

      <div className="p-4 rounded-2xl bg-white/60 backdrop-blur-md border border-white/30">
        <h4 className="text-md font-semibold text-slate-900 mb-2">📋 AI Clinical Insight</h4>
        <p className="text-sm text-slate-800 leading-relaxed">
          {analytics.trend === 'up'
            ? `Strong progress observed. ${childName} shows improving focus and engagement. Continue current approach.`
            : analytics.trend === 'down'
              ? `Slight decrease in recent sessions. Consider reviewing difficulty level or game variety. May need adjustment.`
              : `Consistent performance maintained. Progress is steady. Keep reinforcing successful strategies.`}
        </p>
      </div>
    </div>
  )
}
