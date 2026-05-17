'use client'

import { useState, useEffect, useRef } from 'react'
import { getChatUsers, getChatMessages, sendChatMessage, resolveDoubt } from '@/actions/chat'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import { Send, User, MessageSquare, AlertTriangle, CheckCircle, Sparkles, HelpCircle, Loader2 } from 'lucide-react'

type ChatUser = {
  id: string
  name: string
  role: string
  email: string
}

type Message = {
  id: string
  senderId: string
  senderName: string
  senderRole: string
  receiverId: string
  content: string
  isDoubt: boolean
  doubtStatus: string | null
  createdAt: Date
}

type Props = {
  currentUser: {
    id: string
    name: string
    role: string
  }
}

export function CorporateChatPanel({ currentUser }: Props) {
  const [users, setUsers] = useState<ChatUser[]>([])
  const [selectedUser, setSelectedUser] = useState<ChatUser | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [inputText, setInputText] = useState('')
  const [isDoubt, setIsDoubt] = useState(false)
  const [loadingUsers, setLoadingUsers] = useState(true)
  const [loadingMessages, setLoadingMessages] = useState(false)
  const [sending, setSending] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  // Fetch chat users on mount
  useEffect(() => {
    async function loadUsers() {
      try {
        const fetchedUsers = await getChatUsers()
        setUsers(fetchedUsers)
      } catch (err) {
        toast.error('Failed to load chat contacts')
      } finally {
        setLoadingUsers(false)
      }
    }
    loadUsers()
  }, [])

  // Auto-scroll to bottom of messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Poll for new messages every 4 seconds when a contact is selected
  useEffect(() => {
    if (!selectedUser) return
    const targetId = selectedUser.id

    async function loadMessages() {
      try {
        const list = await getChatMessages(targetId)
        // Convert date strings to Date objects if needed
        const formatted = list.map((m: any) => ({
          ...m,
          createdAt: new Date(m.createdAt)
        }))
        setMessages(formatted)
      } catch (err) {
        console.error('Error fetching messages:', err)
      }
    }

    loadMessages()
    setLoadingMessages(false)

    const interval = setInterval(loadMessages, 4000)
    return () => clearInterval(interval)
  }, [selectedUser])

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedUser || !inputText.trim() || sending) return

    setSending(true)
    const content = inputText.trim()
    const doubtFlag = isDoubt

    try {
      const res = await sendChatMessage(selectedUser.id, content, doubtFlag)
      if (res.success) {
        setInputText('')
        setIsDoubt(false)
        // Append message locally for instant response
        const newMsg: Message = {
          id: res.message!.id,
          senderId: currentUser.role === 'ADMIN' ? 'ADMIN' : currentUser.id,
          senderName: currentUser.name,
          senderRole: currentUser.role,
          receiverId: selectedUser.id,
          content,
          isDoubt: doubtFlag,
          doubtStatus: doubtFlag ? 'PENDING' : null,
          createdAt: new Date()
        }
        setMessages((prev) => [...prev, newMsg])
      } else {
        toast.error(res.error || 'Failed to dispatch message')
      }
    } catch (err) {
      toast.error('Error sending message')
    } finally {
      setSending(false)
    }
  }

  const handleResolveDoubt = async (msgId: string) => {
    try {
      const res = await resolveDoubt(msgId)
      if (res.success) {
        toast.success('Doubt successfully resolved!')
        // Update local message state
        setMessages((prev) =>
          prev.map((m) => (m.id === msgId ? { ...m, doubtStatus: 'RESOLVED' } : m))
        )
      } else {
        toast.error(res.error || 'Failed to resolve doubt')
      }
    } catch (err) {
      toast.error('Error updating doubt status')
    }
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-6 bg-slate-950/20 border border-white/10 rounded-2xl overflow-hidden shadow-2xl h-[650px] backdrop-blur-md">
      {/* Sidebar Pane (Contacts) */}
      <div className="md:col-span-4 border-r border-white/10 bg-slate-900/60 flex flex-col h-full">
        <div className="p-4 border-b border-white/10 flex items-center justify-between bg-slate-900/80">
          <div>
            <h3 className="font-extrabold text-white text-sm flex items-center gap-1.5">
              <MessageSquare className="w-4 h-4 text-primary" /> Corporate Chat
            </h3>
            <p className="text-xxs text-slate-400">Direct workspace channel</p>
          </div>
          <Badge className="bg-primary/20 text-primary border border-primary/30 font-bold text-xxs">
            Secure Desk
          </Badge>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-2 custom-scrollbar">
          {loadingUsers ? (
            <div className="flex flex-col items-center justify-center py-12 gap-3 text-slate-400">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
              <span className="text-xs">Mapping secure channels...</span>
            </div>
          ) : users.length === 0 ? (
            <div className="text-center text-slate-500 py-12 text-xs">
              No contacts associated with your role profile.
            </div>
          ) : (
            users.map((u) => {
              const isSelected = selectedUser?.id === u.id
              const isAdminDesk = u.id === 'ADMIN'

              return (
                <button
                  key={u.id}
                  onClick={() => {
                    setLoadingMessages(true)
                    setSelectedUser(u)
                  }}
                  className={`w-full flex items-start gap-3 p-3 rounded-xl border transition-all text-left ${
                    isSelected
                      ? 'bg-primary/20 border-primary shadow-lg shadow-primary/10'
                      : 'bg-white/5 border-white/5 hover:bg-white/10 hover:border-white/10'
                  }`}
                >
                  <div className={`p-2.5 rounded-lg border ${
                    isAdminDesk 
                      ? 'bg-amber-500/20 border-amber-500/30 text-amber-400'
                      : 'bg-slate-800 border-white/10 text-slate-300'
                  }`}>
                    {isAdminDesk ? (
                      <Sparkles className="w-4 h-4 animate-pulse" />
                    ) : (
                      <User className="w-4 h-4" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-black text-white truncate max-w-[140px] block">
                        {u.name}
                      </span>
                      <Badge className={`text-xxs font-extrabold ${
                        u.role === 'ADMIN' ? 'bg-amber-500/20 text-amber-300 border-amber-500/30' :
                        u.role === 'MANAGER' ? 'bg-blue-500/20 text-blue-300 border-blue-500/30' :
                        'bg-slate-500/20 text-slate-300 border-slate-500/30'
                      }`}>
                        {u.role}
                      </Badge>
                    </div>
                    <span className="text-xxs text-slate-400 truncate block mt-0.5">
                      {u.email}
                    </span>
                  </div>
                </button>
              )
            })
          )}
        </div>
      </div>

      {/* Main Chat/Doubt resolved Window Pane */}
      <div className="md:col-span-8 flex flex-col h-full bg-slate-900/30">
        {selectedUser ? (
          <>
            {/* Thread Header */}
            <div className="p-4 border-b border-white/10 flex items-center justify-between bg-slate-900/60">
              <div>
                <h4 className="text-xs font-black text-white">{selectedUser.name}</h4>
                <p className="text-xxs text-slate-400">Direct active bridge &bull; Secure Encrypted</p>
              </div>
              <div className="flex gap-2">
                <Badge variant="outline" className="text-xxs border-white/10 text-slate-400 font-mono">
                  Channel ID: {selectedUser.id.substring(0, 8)}
                </Badge>
              </div>
            </div>

            {/* Messages Thread list */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
              {loadingMessages ? (
                <div className="flex flex-col items-center justify-center h-full gap-3 text-slate-400">
                  <Loader2 className="w-8 h-8 animate-spin text-primary" />
                  <span className="text-xs">Loading secure transmission history...</span>
                </div>
              ) : messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-slate-500 text-center space-y-2 p-6">
                  <MessageSquare className="w-8 h-8 text-slate-600 animate-pulse" />
                  <p className="text-xs font-bold">No historical transcripts available.</p>
                  <p className="text-xxs text-slate-400">Type a message below to establish active dialogue.</p>
                </div>
              ) : (
                messages.map((m) => {
                  const isMe = m.senderId === currentUser.id || 
                               (currentUser.role === 'ADMIN' && m.senderId === 'ADMIN') ||
                               (currentUser.role !== 'ADMIN' && m.senderId !== 'ADMIN' && m.senderId === currentUser.id)

                  const senderRoleLabel = m.senderId === 'ADMIN' ? 'ADMIN' : m.senderRole

                  return (
                    <div
                      key={m.id}
                      className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                    >
                      <div className="flex items-center gap-1.5 mb-1">
                        <span className="text-xxs text-slate-400 font-bold">{m.senderName}</span>
                        <Badge className={`px-1 py-0.5 font-extrabold text-[8px] scale-90 ${
                          senderRoleLabel === 'ADMIN' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' :
                          senderRoleLabel === 'MANAGER' ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30' :
                          'bg-slate-500/20 text-slate-300 border border-slate-500/30'
                        }`}>
                          {senderRoleLabel}
                        </Badge>
                      </div>

                      {m.isDoubt ? (
                        /* Doubt Message Frame styled beautifully with high impact warning yellow colors */
                        <div className={`p-4 rounded-xl border text-xs max-w-[85%] relative overflow-hidden transition-all shadow-lg ${
                          m.doubtStatus === 'RESOLVED'
                            ? 'bg-emerald-500/5 border-emerald-500/30 text-emerald-100 shadow-emerald-950/20'
                            : 'bg-amber-500/5 border-amber-500/40 text-amber-100 shadow-amber-950/30 animate-pulse border-dashed'
                        }`}>
                          {/* Doubt Ribbon Glow background */}
                          <div className={`absolute top-0 right-0 w-2 h-full ${
                            m.doubtStatus === 'RESOLVED' ? 'bg-emerald-500' : 'bg-amber-500'
                          }`} />

                          <div className="flex items-start gap-2.5">
                            <div className={`p-1.5 rounded-lg border mt-0.5 ${
                              m.doubtStatus === 'RESOLVED'
                                ? 'bg-emerald-500/20 border-emerald-500/30 text-emerald-400'
                                : 'bg-amber-500/20 border-amber-500/30 text-amber-400'
                            }`}>
                              {m.doubtStatus === 'RESOLVED' ? (
                                <CheckCircle className="w-4 h-4" />
                              ) : (
                                <HelpCircle className="w-4 h-4" />
                              )}
                            </div>

                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-4 mb-1">
                                <span className={`text-xxs font-black tracking-wide uppercase ${
                                  m.doubtStatus === 'RESOLVED' ? 'text-emerald-400' : 'text-amber-400'
                                }`}>
                                  ❓ INDIVIDUAL DOUBT RAISED
                                </span>
                                <Badge className={`text-[9px] font-black tracking-wider uppercase px-2 py-0.5 rounded ${
                                  m.doubtStatus === 'RESOLVED'
                                    ? 'bg-emerald-500 text-slate-950 font-black'
                                    : 'bg-amber-500 text-slate-950 font-black'
                                }`}>
                                  {m.doubtStatus}
                                </Badge>
                              </div>
                              <p className="leading-relaxed mt-1 font-semibold">{m.content}</p>
                              
                              {/* Action Resolve Button */}
                              {m.doubtStatus === 'PENDING' && !isMe && (
                                <button
                                  onClick={() => handleResolveDoubt(m.id)}
                                  className="mt-3 flex items-center gap-1 px-3 py-1.5 text-xxs font-black rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white transition-all shadow-md active:scale-95 cursor-pointer"
                                >
                                  <CheckCircle className="w-3.5 h-3.5" /> Resolve and Lock Doubt
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      ) : (
                        /* Normal Direct Chat Message Bubble styling */
                        <div className={`p-3 rounded-2xl text-xs max-w-[80%] leading-relaxed ${
                          isMe
                            ? 'bg-primary border border-primary/20 text-white rounded-tr-none'
                            : 'bg-white/5 border border-white/10 text-slate-100 rounded-tl-none'
                        }`}>
                          {m.content}
                        </div>
                      )}
                      
                      <span className="text-[9px] text-slate-500 mt-1 font-mono">
                        {m.createdAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  )
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input Submission Console Form */}
            <form onSubmit={handleSendMessage} className="p-4 border-t border-white/10 bg-slate-900/80 space-y-3">
              <div className="flex gap-3 items-center">
                {/* Doubt Raising Toggle Selector */}
                <label className={`flex items-center gap-2 px-3 py-2 border rounded-xl cursor-pointer select-none transition-all ${
                  isDoubt
                    ? 'bg-amber-500/20 border-amber-500/40 text-amber-300 shadow-md shadow-amber-950/30'
                    : 'bg-white/5 border-white/5 text-slate-400 hover:bg-white/10 hover:text-white'
                }`}>
                  <input
                    type="checkbox"
                    checked={isDoubt}
                    onChange={(e) => setIsDoubt(e.target.checked)}
                    className="rounded border-white/10 text-amber-500 focus:ring-amber-500 h-4 w-4 bg-slate-900 cursor-pointer"
                  />
                  <span className="text-xxs font-black uppercase flex items-center gap-1">
                    <AlertTriangle className={`w-3.5 h-3.5 ${isDoubt ? 'animate-bounce text-amber-400' : 'text-slate-400'}`} />
                    Raise as Doubt
                  </span>
                </label>

                {isDoubt && (
                  <span className="text-[10px] text-amber-400/80 font-semibold animate-pulse">
                    ⚠️ Marked as an individual doubt to get resolved by target contact
                  </span>
                )}
              </div>

              <div className="flex gap-3">
                <input
                  type="text"
                  placeholder={
                    isDoubt 
                      ? "Describe your professional doubt or target blocker clearly..."
                      : `Send secure message to ${selectedUser.name}...`
                  }
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  className={`flex-1 text-xs bg-slate-950/40 border rounded-xl text-white px-4 py-3 focus:outline-none transition-all font-semibold ${
                    isDoubt 
                      ? 'border-amber-500/40 focus:border-amber-500 shadow-sm shadow-amber-950/30' 
                      : 'border-white/10 focus:border-primary'
                  }`}
                />
                <button
                  type="submit"
                  disabled={sending || !inputText.trim()}
                  className={`px-5 py-3 rounded-xl font-black text-xs transition-all shadow-lg flex items-center justify-center gap-1.5 ${
                    isDoubt
                      ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-amber-950/20'
                      : 'bg-primary hover:bg-primary/95 text-white shadow-primary/20'
                  } active:scale-95 disabled:opacity-50 disabled:pointer-events-none cursor-pointer`}
                >
                  <Send className="w-3.5 h-3.5" /> Dispatch
                </button>
              </div>
            </form>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-8 space-y-4">
            <div className="p-5 rounded-2xl bg-white/5 border border-white/5 text-slate-400 shadow-xl relative group">
              <div className="absolute inset-0 bg-primary/5 rounded-2xl blur-xl group-hover:bg-primary/10 transition-all" />
              <MessageSquare className="w-10 h-10 text-primary mx-auto animate-pulse" />
            </div>
            <div className="max-w-md space-y-2">
              <h4 className="font-extrabold text-white text-sm">Secure Communications Bridge</h4>
              <p className="text-xxs text-slate-400 leading-relaxed">
                Connect directly with your team. Employees can message Reporting Managers or Admin Support, and Managers can dialogue with subordinates or the executive desk.
              </p>
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-900 border border-white/10 text-[9px] font-mono text-slate-500">
                🔒 AES-256 Workspace Encrypted
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
