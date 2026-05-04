'use client'

import { useRef, useState } from 'react'

const USER_ID = 'cave-user'

export default function Home() {
  const [input, setInput] = useState('')
  const [output, setOutput] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const sessionIdRef = useRef<string | null>(null)

  async function getOrCreateSession(): Promise<string> {
    if (sessionIdRef.current) return sessionIdRef.current

    const res = await fetch('/api/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: USER_ID }),
    })
    const data = await res.json()
    if (!res.ok || !data.sessionId) throw new Error(data.error ?? 'Session creation failed')
    sessionIdRef.current = data.sessionId
    return data.sessionId
  }

  async function handleCompress() {
    if (!input.trim() || loading) return

    setLoading(true)
    setOutput('')
    setError('')

    try {
      const sessionId = await getOrCreateSession()

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: USER_ID, sessionId, message: input.trim() }),
      })

      if (!res.ok) {
        const text = await res.text()
        throw new Error(text || `HTTP ${res.status}`)
      }

      const reader = res.body!.getReader()
      const decoder = new TextDecoder()
      let buf = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buf += decoder.decode(value, { stream: true })
        const lines = buf.split('\n')
        buf = lines.pop()!

        for (const line of lines) {
          if (!line.startsWith('data:')) continue
          const raw = line.slice(5).trim()
          if (!raw || raw === '[DONE]') continue
          try {
            const { text } = JSON.parse(raw)
            if (text) setOutput(prev => prev + text)
          } catch { /* skip */ }
        }
      }
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e))
      sessionIdRef.current = null
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen bg-stone-950 text-stone-100 flex flex-col items-center justify-center px-4 py-16">
      <div className="mb-10 text-center">
        <h1 className="text-5xl font-black tracking-tight text-amber-400 uppercase mb-2">
          🦴 Caveman Compressor
        </h1>
        <p className="text-stone-400 text-sm tracking-widest uppercase">
          Give long text. Me make short.
        </p>
      </div>

      <div className="w-full max-w-2xl space-y-4">
        <textarea
          className="w-full h-44 bg-stone-800 text-stone-100 rounded-xl p-4 text-sm leading-relaxed resize-none border border-stone-700 focus:outline-none focus:border-amber-500 placeholder:text-stone-500 transition"
          placeholder="Paste your verbose corporate gibberish here..."
          value={input}
          onChange={e => setInput(e.target.value)}
          disabled={loading}
        />

        <button
          onClick={handleCompress}
          disabled={loading || !input.trim()}
          className="w-full py-3 rounded-xl font-bold uppercase tracking-widest text-sm transition
            bg-amber-500 text-stone-950 hover:bg-amber-400
            disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {loading ? 'Compressing...' : 'Compress'}
        </button>

        {(output || loading) && (
          <div className="bg-stone-900 border border-stone-700 rounded-xl p-5">
            <p className="text-xs text-stone-500 uppercase tracking-widest mb-3">Caveman say:</p>
            <p className="font-mono text-amber-300 text-lg leading-relaxed whitespace-pre-wrap">
              {output}
              {loading && <span className="animate-pulse text-amber-500">▍</span>}
            </p>
          </div>
        )}

        {error && (
          <div className="bg-red-950 border border-red-800 rounded-xl p-4 text-red-300 text-sm font-mono">
            {error}
          </div>
        )}
      </div>

      <footer className="mt-16 text-stone-600 text-xs tracking-widest uppercase">
        Powered by Google ADK · Vertex AI Agent Runtime
      </footer>
    </main>
  )
}
