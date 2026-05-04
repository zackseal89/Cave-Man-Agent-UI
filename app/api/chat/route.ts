import { getGoogleAuth } from '@/lib/auth'

const AGENT_BASE =
  'https://us-central1-aiplatform.googleapis.com/v1/projects/117535113501/locations/us-central1/reasoningEngines/4108783143777992704'

export async function POST(req: Request) {
  const { userId, sessionId, message } = await req.json()

  const auth = getGoogleAuth()
  const token = await auth.getAccessToken()

  const upstream = await fetch(`${AGENT_BASE}:streamQuery?alt=sse`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      class_method: 'async_stream_query',
      input: { user_id: userId, session_id: sessionId, message },
    }),
  })

  if (!upstream.ok) {
    const text = await upstream.text()
    return new Response(text, { status: upstream.status })
  }

  const encoder = new TextEncoder()

  const stream = new ReadableStream({
    async start(controller) {
      const reader = upstream.body!.getReader()
      const decoder = new TextDecoder()
      let buf = ''

      try {
        while (true) {
          const { done, value } = await reader.read()
          if (done) break

          buf += decoder.decode(value, { stream: true })
          const lines = buf.split('\n')
          buf = lines.pop()!   // keep incomplete last line in buffer

          for (const line of lines) {
            // Agent Runtime streams raw NDJSON (no "data:" prefix)
            // Strip optional "data:" prefix for forward-compat, then parse JSON
            const raw = line.startsWith('data:') ? line.slice(5).trim() : line.trim()
            if (!raw || raw === '[DONE]') continue

            try {
              const event = JSON.parse(raw)
              // ADK event shape: { author, content: { parts: [{ text }] }, ... }
              const parts: Array<{ text?: string }> = event?.content?.parts ?? []
              for (const part of parts) {
                if (part.text) {
                  controller.enqueue(
                    encoder.encode(`data: ${JSON.stringify({ text: part.text })}\n\n`)
                  )
                }
              }
            } catch {
              // non-JSON line — skip
            }
          }
        }
      } finally {
        controller.enqueue(encoder.encode('data: [DONE]\n\n'))
        controller.close()
      }
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    },
  })
}
