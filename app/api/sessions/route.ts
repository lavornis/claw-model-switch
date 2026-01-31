import { NextResponse } from 'next/server'
import { readFile } from 'fs/promises'
import { homedir } from 'os'
import { readFileSync } from 'fs'

let cachedSessions: any = null
let cacheTime = 0
const CACHE_TTL = 10000

export async function GET() {
  const now = Date.now()

  if (cachedSessions && (now - cacheTime) < CACHE_TTL) {
    return NextResponse.json(cachedSessions)
  }

  try {
    const sessionsPath = `${homedir()}/.clawdbot/agents/main/sessions/sessions.json`
    const sessionsContent = await readFile(sessionsPath, 'utf-8')
    const sessionsObj = JSON.parse(sessionsContent)

    const sessionsArray = Object.entries(sessionsObj).map(([key, value]: [string, any]) => ({
      key,
      ...value
    }))

    const mainSession = sessionsArray.find((s: any) => s.key === 'agent:main:main')

    // Use modelOverride if available, otherwise fall back to model from history
    let activeModel = null
    let activeProvider = null

    if (mainSession) {
      // Check for modelOverride first (this is the actual current model)
      if (mainSession.modelOverride && mainSession.providerOverride) {
        activeModel = mainSession.modelOverride
        activeProvider = mainSession.providerOverride
        // Combine into full model key
        activeModel = `${mainSession.providerOverride}/${mainSession.modelOverride}`
      } else if (mainSession.model) {
        activeModel = mainSession.model
        // Try to extract provider from model string if it contains /
        if (mainSession.model.includes('/')) {
          const parts = mainSession.model.split('/')
          activeProvider = parts[0]
          activeModel = mainSession.model
        } else {
          // No provider prefix, use model as-is
          activeModel = mainSession.model
        }
      } else if (mainSession.sessionFile) {
        // Fallback: read from session file history
        try {
          const sessionFileContent = readFileSync(mainSession.sessionFile, 'utf-8')
          const lines = sessionFileContent.trim().split('\n')

          for (let i = lines.length - 1; i >= 0; i--) {
            try {
              const line = lines[i].trim()
              if (!line) continue

              const msg = JSON.parse(line)
              if (msg.message?.model) {
                activeModel = msg.message.model
                break
              }
              if (msg.model) {
                activeModel = msg.model
                break
              }
            } catch (e) {
              // Skip malformed lines
            }
          }
        } catch (e) {
          console.error('Failed to read session file:', e)
        }
      }
    }

    cachedSessions = {
      activeModel,
      sessions: sessionsArray.map((s: any) => ({
        key: s.key,
        kind: s.chatType || 'unknown',
        age: s.updatedAt ? new Date(s.updatedAt).toISOString() : null,
        model: s.model,
        modelOverride: s.modelOverride,
        providerOverride: s.providerOverride,
        tokens: s.contextTokens || 0
      }))
    }

    cacheTime = now

    return NextResponse.json(cachedSessions)
  } catch (error) {
    console.error('Error reading sessions:', error)
    return NextResponse.json({ error: 'Failed to read sessions' }, { status: 500 })
  }
}

export async function DELETE() {
  cachedSessions = null
  cacheTime = 0
  return NextResponse.json({ success: true })
}
