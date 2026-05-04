import { NextResponse } from 'next/server'
import { getGoogleAuth } from '@/lib/auth'

const AGENT_BASE =
  'https://us-central1-aiplatform.googleapis.com/v1/projects/117535113501/locations/us-central1/reasoningEngines/4108783143777992704'

export async function POST(req: Request) {
  const { userId } = await req.json()

  const auth = getGoogleAuth()
  const token = await auth.getAccessToken()

  const res = await fetch(`${AGENT_BASE}:query`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      class_method: 'async_create_session',
      input: { user_id: userId },
    }),
  })

  if (!res.ok) {
    const text = await res.text()
    return NextResponse.json({ error: text }, { status: res.status })
  }

  const data = await res.json()
  // Session ID lives at data.output.id (ADK wraps it in output)
  const sessionId = data?.output?.id ?? data?.id ?? null
  return NextResponse.json({ sessionId })
}
