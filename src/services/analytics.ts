const SESSIONS_KEY = 'gameSessionsAnalytics'

export type GameSession = {
  _id: string
  childId: string
  gameName: string
  score: number
  accuracy: number
  timestamp: Date
  focusHoldSeconds: number
}

function readSessions(): GameSession[] {
  const raw = localStorage.getItem(SESSIONS_KEY)
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw) as Array<GameSession & { timestamp: string }>
    return parsed.map(s => ({
      ...s,
      timestamp: new Date(s.timestamp),
    }))
  } catch {
    return []
  }
}

function writeSessions(sessions: GameSession[]): void {
  const toStore = sessions.map(s => ({
    ...s,
    timestamp: s.timestamp.toISOString(),
  }))
  localStorage.setItem(SESSIONS_KEY, JSON.stringify(toStore))
}

export function recordGameSession(childId: string, gameName: string, score: number, accuracy: number, focusHoldSeconds: number = 0): GameSession {
  const session: GameSession = {
    _id: `session_${Date.now()}_${Math.random()}`,
    childId,
    gameName,
    score,
    accuracy,
    timestamp: new Date(),
    focusHoldSeconds,
  }
  const sessions = readSessions()
  sessions.push(session)
  writeSessions(sessions)
  return session
}

export function getChildSessions(childId: string): GameSession[] {
  const all = readSessions()
  return all.filter(s => s.childId === childId).sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime())
}

export function getChildAnalytics(childId: string) {
  const sessions = getChildSessions(childId)
  if (sessions.length === 0) {
    return {
      totalSessions: 0,
      averageScore: 0,
      averageAccuracy: 0,
      trend: 'stable' as const,
      lastSession: null,
      improvementPercent: 0,
      chartData: [],
      weeklySessions: [],
    }
  }

  const totalSessions = sessions.length
  const averageScore = Math.round(sessions.reduce((a, s) => a + s.score, 0) / totalSessions)
  const averageAccuracy = Math.round(sessions.reduce((a, s) => a + s.accuracy, 0) / totalSessions)
  const lastSession = sessions[sessions.length - 1]

  let trend: 'up' | 'down' | 'stable' = 'stable'
  let improvementPercent = 0

  if (sessions.length >= 2) {
    const firstHalf = sessions.slice(0, Math.ceil(sessions.length / 2))
    const secondHalf = sessions.slice(Math.ceil(sessions.length / 2))
    const avgFirst = firstHalf.reduce((a, s) => a + s.score, 0) / firstHalf.length
    const avgSecond = secondHalf.reduce((a, s) => a + s.score, 0) / secondHalf.length
    improvementPercent = Math.round(((avgSecond - avgFirst) / avgFirst) * 100)

    if (improvementPercent > 5) trend = 'up'
    else if (improvementPercent < -5) trend = 'down'
    else trend = 'stable'
  }

  const chartData = sessions.map((s, idx) => ({
    session: `S${idx + 1}`,
    score: s.score,
    accuracy: s.accuracy,
    timestamp: s.timestamp.toLocaleDateString(),
  }))

  const weeklyMap: Record<string, number> = {}
  sessions.forEach(s => {
    const d = s.timestamp
    const firstJan = new Date(d.getFullYear(), 0, 1)
    const days = Math.floor((d.getTime() - firstJan.getTime()) / 86400000)
    const week = Math.ceil((d.getDay() + 1 + days) / 7)
    const key = `${d.getFullYear()}-W${week}`
    weeklyMap[key] = (weeklyMap[key] || 0) + 1
  })
  const weeklySessions = Object.entries(weeklyMap)
    .sort(([a], [b]) => (a > b ? 1 : -1))
    .map(([week, count]) => ({ week, sessions: count }))

  return {
    totalSessions,
    averageScore,
    averageAccuracy,
    trend,
    lastSession,
    improvementPercent,
    chartData,
    weeklySessions,
  }
}
