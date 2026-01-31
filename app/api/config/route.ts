import { NextResponse } from 'next/server'
import { readFile } from 'fs/promises'
import { homedir } from 'os'

let cachedConfig: any = null
let cacheTime = 0
const CACHE_TTL = 30000

export async function GET() {
  const now = Date.now()

  if (cachedConfig && (now - cacheTime) < CACHE_TTL) {
    return NextResponse.json(cachedConfig)
  }

  try {
    const configPath = `${homedir()}/.clawdbot/moltbot.json`
    const configContent = await readFile(configPath, 'utf-8')
    const config = JSON.parse(configContent)

    cachedConfig = config
    cacheTime = now

    return NextResponse.json(config)
  } catch (error) {
    console.error('Error reading config:', error)
    return NextResponse.json({ error: 'Failed to read config' }, { status: 500 })
  }
}

export async function DELETE() {
  cachedConfig = null
  cacheTime = 0
  return NextResponse.json({ success: true })
}
