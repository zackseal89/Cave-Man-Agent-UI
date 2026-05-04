# 🦴 Caveman Compressor — UI

Next.js 16 frontend for the [Caveman Agent](https://github.com/zackseal89/Cave-Man-Agent-ADK-) — an ADK agent deployed to Vertex AI Agent Runtime that compresses verbose text into terse caveman-speak.

> *"We need to leverage core competencies to synergize cross-functional teams."*
> → **"Use best skill. Team join. Value grow."**

## Stack

- **Next.js 16** App Router + Turbopack, TypeScript, Tailwind CSS v4
- **google-auth-library** for Bearer-token auth against Vertex AI
- **Server-side SSE proxy** — credentials never leave the server
- **Backend:** [Vertex AI Agent Runtime](https://cloud.google.com/vertex-ai/generative-ai/docs/agent-runtime) (Reasoning Engine `4108783143777992704`, project `gen-lang-client-0209203950`)

## Architecture

```
Browser  ──►  /api/session   ──►  Agent Runtime :query  (async_create_session)
Browser  ──►  /api/chat (SSE) ──►  Agent Runtime :streamQuery  (async_stream_query)
```

The chat route proxies the upstream stream, parses ADK event JSON, and forwards `text` deltas to the browser as SSE.

## Local Development

```bash
gcloud auth application-default login   # one-time
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Deploy on Vercel

1. Create a service account in the GCP project with role `roles/aiplatform.user`
2. Download a JSON key
3. In Vercel project settings → Environment Variables, add:
   - **Name:** `GOOGLE_SA_KEY`
   - **Value:** paste the full JSON contents of the key file (single line)
4. Push to GitHub and import the repo in Vercel — that's it.

The auth helper at `lib/auth.ts` automatically uses `GOOGLE_SA_KEY` when present, and falls back to local ADC otherwise.

## Files

| Path | Purpose |
|---|---|
| `app/page.tsx` | Caveman-themed chat UI with streaming output |
| `app/api/session/route.ts` | Creates an Agent Runtime session |
| `app/api/chat/route.ts` | SSE proxy that streams the agent response |
| `lib/auth.ts` | Auth helper — works on both Vercel and local |
