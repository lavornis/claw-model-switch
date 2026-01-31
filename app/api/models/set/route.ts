import { NextResponse } from 'next/server'
import { exec } from 'child_process'
import { promisify } from 'util'

const execAsync = promisify(exec)

export async function POST(request: Request) {
  try {
    const { model } = await request.json()

    if (!model) {
      return NextResponse.json({ error: 'Model is required' }, { status: 400 })
    }

    console.log('[SET MODEL] Setting model to:', model)

    // Use moltbot CLI to set the model
    try {
      await execAsync(`moltbot models set ${model}`)
      console.log('[SET MODEL] Successfully set model to:', model)
      return NextResponse.json({ success: true, model })
    } catch (error: any) {
      console.error('[SET MODEL ERROR]', error)
      return NextResponse.json({ error: error.message || 'Failed to set model' }, { status: 500 })
    }
  } catch (error: any) {
    console.error('[SET MODEL ERROR]', error)
    return NextResponse.json({ error: error.message || 'Invalid request' }, { status: 400 })
  }
}
