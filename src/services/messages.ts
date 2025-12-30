export type Message = {
  id: string
  senderRole: 'doctor' | 'parent'
  senderId: string
  receiverId: string
  content: string
  timestamp: number
}

const STORAGE_KEY = 'careMessages'

function readMessages(): Message[] {
  const raw = localStorage.getItem(STORAGE_KEY)
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw) as Message[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function writeMessages(messages: Message[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(messages))
}

export function sendMessage(message: Omit<Message, 'id' | 'timestamp'>): Message {
  const msg: Message = {
    ...message,
    id: `msg_${Date.now()}_${Math.random()}`,
    timestamp: Date.now(),
  }
  const messages = readMessages()
  messages.push(msg)
  writeMessages(messages)
  return msg
}

export function getConversation(doctorId: string, childId: string): Message[] {
  return readMessages()
    .filter(m => (m.senderId === doctorId && m.receiverId === childId) || (m.senderId === childId && m.receiverId === doctorId))
    .sort((a, b) => a.timestamp - b.timestamp)
}
