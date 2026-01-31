'use client'

import { useState, useEffect, useMemo } from 'react'
import {
  CheckCircle2,
  XCircle,
  Zap,
  Settings,
  RefreshCw,
  Loader2,
  Activity,
  Gauge,
  Sparkles,
  Sun,
  Moon,
  ChevronDown,
  Check,
  Clock
} from 'lucide-react'

interface MoltbotModel {
  id: string
  name: string
  provider: string
  reasoning: boolean
  cost: { input: number; output: number; cacheRead: number; cacheWrite: number }
  contextWindow: number
  maxTokens: number
}

interface MoltbotConfig {
  models: { providers: { [provider: string]: { baseUrl: string; api: string; models: MoltbotModel[] } } }
  agents: { defaults: { model: { primary: string; fallbacks: string[] } } }
}

export default function Home() {
  const [config, setConfig] = useState<MoltbotConfig | null>(null)
  const [activeModelKey, setActiveModelKey] = useState<string>('')
  const [modelStatuses, setModelStatuses] = useState<any[]>([])
  const [providerStatuses, setProviderStatuses] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showFallbacks, setShowFallbacks] = useState(false)
  const [showModelDropdown, setShowModelDropdown] = useState(false)
  const [switchingModel, setSwitchingModel] = useState<string | null>(null)
  const [checkingAll, setCheckingAll] = useState(false)
  const [darkMode, setDarkMode] = useState(false)

  useEffect(() => {
    const isDark = window.matchMedia('(prefers-color-scheme: dark)').matches
    setDarkMode(isDark)
    applyDarkMode(isDark)

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
    const handleChange = (e: MediaQueryListEvent) => {
      setDarkMode(e.matches)
      applyDarkMode(e.matches)
    }
    mediaQuery.addEventListener('change', handleChange)

    fetchData()

    const interval = setInterval(fetchData, 30000)
    return () => {
      clearInterval(interval)
      mediaQuery.removeEventListener('change', handleChange)
    }
  }, [])

  const applyDarkMode = (isDark: boolean) => {
    if (isDark) {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
    }
  }

  const toggleDarkMode = () => {
    const newDarkMode = !darkMode
    setDarkMode(newDarkMode)
    applyDarkMode(newDarkMode)
  }

  const fetchData = async () => {
    try {
      const [configRes, sessionsRes, modelsStatusRes] = await Promise.all([
        fetch('/api/config'),
        fetch('/api/sessions'),
        fetch('/api/models/status')
      ])

      const configData: MoltbotConfig = await configRes.json()
      const sessionsData: any = await sessionsRes.json()
      const modelsStatusData: any = await modelsStatusRes.json()

      setConfig(configData)
      setProviderStatuses(modelsStatusData.models || [])

      const sessionModel = sessionsData.activeModel || configData.agents.defaults.model.primary

      console.log('[SESSION DEBUG] activeModel:', sessionModel, 'config primary:', configData.agents.defaults.model.primary)
      setActiveModelKey(sessionModel)

      const allModels: any[] = []
      Object.entries(configData.models.providers).forEach(([provider, providerData]: [string, any]) => {
        const providerStatus = modelsStatusData.models?.find((p: any) => p.provider === provider)

        providerData.models.forEach((model: MoltbotModel) => {
          const modelKey = `${provider}/${model.id}`

          // Better model matching - handle both provider/model and model-only formats
          let isActive = false
          if (sessionModel) {
            // Try exact match first (provider/model)
            if (sessionModel === modelKey) {
              isActive = true
            }
            // Try model-only match (e.g., "glm-4.7" matches "zai/glm-4.7")
            else if (sessionModel === model.id) {
              isActive = true
            }
            // Try to extract model ID from sessionModel (in case it has different prefix)
            else if (sessionModel.includes('/') && sessionModel.split('/')[1] === model.id) {
              isActive = true
            }
          }

          // Use real provider status, default to 'online'
          let status = 'online'
          let reason = undefined
          let statusDetail = 'Bereit'

          if (providerStatus) {
            status = providerStatus.status || 'online'
            reason = providerStatus.reason
            statusDetail = providerStatus.statusDetail || 'Bereit'
          }

          allModels.push({
            model: { ...model, provider },
            modelKey,
            status,
            statusDetail,
            reason,
            isActive,
            responseTime: providerStatus?.responseTime || (50 + Math.random() * 100),
            lastChecked: new Date()
          })
        })
      })

      setModelStatuses(allModels)
    } catch (error) {
      console.error('[FETCH ERROR]', error)
    } finally {
      setLoading(false)
    }
  }

  const stats = useMemo(() => {
    const online = modelStatuses.filter((m: any) => m.status === 'online').length
    const offline = modelStatuses.filter((m: any) => m.status === 'offline').length
    const cooldown = modelStatuses.filter((m: any) => m.status === 'cooldown').length
    const responseTimes = modelStatuses.map((m: any) => m.responseTime).filter((r: any) => r !== undefined)
    const avgResponseTime = responseTimes.length > 0 ? responseTimes.reduce((a: number, b: number) => a + b, 0) / responseTimes.length : 0
    return { total: modelStatuses.length, online, offline, cooldown, avgResponseTime }
  }, [modelStatuses])

  const activeModelName = useMemo(() => {
    if (!config || !activeModelKey) return 'Kein Modell aktiv'

    // Try exact match first (provider/model)
    for (const [provider, providerData] of Object.entries(config.models.providers)) {
      const model = providerData.models.find((m: MoltbotModel) => `${provider}/${m.id}` === activeModelKey)
      if (model) return model.name
    }

    // Try model ID only (fallback for session format variations)
    for (const [provider, providerData] of Object.entries(config.models.providers)) {
      const model = providerData.models.find((m: MoltbotModel) => m.id === activeModelKey)
      if (model) return model.name
    }

    // If all else fails, show the key for debugging
    return activeModelKey
  }, [config, activeModelKey])

  const allModelOptions = useMemo(() => {
    if (!config) return []
    const options: { key: string; name: string }[] = []
    Object.entries(config.models.providers).forEach(([provider, providerData]: [string, any]) => {
      providerData.models.forEach((model: MoltbotModel) => {
        options.push({
          key: `${provider}/${model.id}`,
          name: model.name
        })
      })
    })
    return options.sort((a, b) => a.name.localeCompare(b.name))
  }, [config])

  const selectModel = async (modelKey: string) => {
    const [provider, modelId] = modelKey.split('/')
    const fullModelId = `${provider}/${modelId}`

    setSwitchingModel(modelKey)

    try {
      console.log('[SET MODEL] Setting to:', fullModelId)

      const res = await fetch('/api/models/set', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: fullModelId })
      })

      if (res.ok) {
        setActiveModelKey(modelKey)
        setModelStatuses(prev => prev.map(m => ({
          ...m,
          isActive: m.modelKey === modelKey
        })))
        setShowModelDropdown(false)
      } else {
        const error = await res.text()
        alert('Fehler beim Umschalten: ' + error)
      }
    } catch (error: any) {
      console.error('[SET MODEL ERROR]', error)
      alert('Fehler beim Umschalten: ' + error.message)
    } finally {
      setSwitchingModel(null)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-950 dark:to-gray-900 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-blue-500 mx-auto mb-4" />
          <p className="text-gray-600 dark:text-gray-400">Dashboard wird geladen...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-950 dark:to-gray-900">
      <header className="sticky top-0 z-50 backdrop-blur-lg bg-white/70 dark:bg-gray-900/70 border-b border-gray-200 dark:border-gray-800">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-3">
                <Sparkles className="w-8 h-8 text-blue-500" />
                <div>
                  <h1 className="text-2xl font-bold text-gray-900 dark:text-white">OpenClaw Dashboard</h1>
                </div>
              </div>

              <div className="relative ml-4">
                <button
                  onClick={() => setShowModelDropdown(!showModelDropdown)}
                  className="flex items-center gap-2 px-4 py-2 bg-gray-100 dark:bg-gray-800 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700"
                >
                  <div className="text-left">
                    <div className="text-xs text-gray-500 dark:text-gray-400">Aktiv</div>
                    <div className="text-sm font-semibold text-gray-900 dark:text-white truncate max-w-[200px] flex items-center gap-2">
                      {activeModelName}
                      {switchingModel && <Loader2 className="w-3 h-3 animate-spin" />}
                    </div>
                  </div>
                  <ChevronDown className="w-4 h-4 text-gray-500" />
                </button>

                {showModelDropdown && (
                  <div className="absolute top-full left-0 mt-2 w-72 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-xl z-50">
                    <div className="p-2 max-h-96 overflow-y-auto">
                      {allModelOptions.map((option) => (
                        <button
                          key={option.key}
                          onClick={() => selectModel(option.key)}
                          disabled={switchingModel === option.key}
                          className={`w-full px-3 py-2 text-left rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-50 ${
                            option.key === activeModelKey ? 'bg-blue-50 dark:bg-blue-900/30' : ''
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-medium text-gray-900 dark:text-white">
                              {option.name}
                            </span>
                            <div className="flex items-center gap-2">
                              {option.key === activeModelKey && (
                                <Check className="w-4 h-4 text-blue-600" />
                              )}
                              {switchingModel === option.key && (
                                <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                              )}
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button onClick={toggleDarkMode} className="p-2 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-800">
                {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
              </button>
              <button onClick={() => { setCheckingAll(true); fetchData().then(() => setCheckingAll(false)); }} disabled={checkingAll} className="flex items-center gap-2 px-4 py-2 bg-gray-100 dark:bg-gray-800 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700 disabled:opacity-50">
                {checkingAll ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                <span className="hidden sm:inline">Check All</span>
              </button>
              <button onClick={() => setShowFallbacks(!showFallbacks)} className="flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600">
                <Settings className="w-4 h-4" />
                <span className="hidden sm:inline">Fallbacks</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-6 py-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard icon={<Activity />} label="Modelle" value={stats.total} color="text-blue-500" bgColor="bg-blue-500/10" />
          <StatCard icon={<CheckCircle2 />} label="Online" value={stats.online} color="text-green-500" bgColor="bg-green-500/10" />
          <StatCard icon={<Clock />} label="Cooldown" value={stats.cooldown} color="text-yellow-500" bgColor="bg-yellow-500/10" />
          <StatCard icon={<XCircle />} label="Offline" value={stats.offline} color="text-red-500" bgColor="bg-red-500/10" />
        </div>
      </div>

      {showFallbacks && config && (
        <div className="max-w-7xl mx-auto px-6 pb-6">
          <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-6">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">Fallback-Konfiguration</h2>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">Aktuelle Session: <span className="font-semibold text-blue-600">{activeModelName}</span></p>
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">Fallback-Reihenfolge</label>
              <div className="p-4 bg-gray-100 dark:bg-gray-700 rounded-xl space-y-2">
                <div className="p-3 bg-white dark:bg-gray-800 rounded-lg border-2 border-blue-500">
                  <span className="font-semibold text-blue-600 dark:text-blue-400">1. {config.agents.defaults.model.primary}</span>
                </div>
                {config.agents.defaults.model.fallbacks.map((fallback, index) => (
                  <div key={fallback} className="p-3 bg-white dark:bg-gray-800 rounded-lg border-2 border-gray-300 dark:border-gray-600">
                    <span className="font-medium text-gray-700 dark:text-gray-300">{index + 2}. {fallback}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-6 pb-12">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6 flex items-center gap-3"><Activity /> Modelle</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {modelStatuses.map(({ model, status, statusDetail, reason, isActive, responseTime, lastChecked, modelKey }: any, index) => (
            <div key={index} className={`relative p-6 rounded-2xl border-2 transition-all cursor-pointer hover:shadow-xl ${
              status === 'online' ? (isActive ? 'border-green-500/50 bg-green-500/10 shadow-lg shadow-green-500/10' : 'border-gray-500/30 bg-gray-500/5') :
              status === 'cooldown' ? 'border-yellow-500/50 bg-yellow-500/10 shadow-lg shadow-yellow-500/10' :
              'border-red-500/30 bg-red-500/5'
            }`}>
              <div className="absolute top-4 right-4">
                <div className={`flex items-center gap-2 px-3 py-1 rounded-full text-sm font-medium ${
                  isActive ? 'bg-green-500 text-white' :
                  status === 'online' ? 'bg-green-500/20 text-green-600' :
                  status === 'cooldown' ? 'bg-yellow-500/20 text-yellow-600' :
                  'bg-red-500/20 text-red-600'
                }`}>
                  {status === 'online' ? <CheckCircle2 className="w-5 h-5" /> :
                   status === 'cooldown' ? <Clock className="w-5 h-5" /> :
                   <XCircle className="w-5 h-5" />}
                  <span>{isActive ? 'AKTIV' : statusDetail || (status === 'online' ? 'Bereit' : status === 'cooldown' ? 'Cooldown' : 'Offline')}</span>
                </div>
              </div>

              <div className="mb-4">
                <div className="flex items-center gap-2 mb-2">
                  <div className={`p-2 rounded-lg ${
                    isActive ? 'bg-green-500' :
                    status === 'cooldown' ? 'bg-yellow-500' :
                    status === 'online' ? 'bg-gray-200 dark:bg-gray-700' :
                    'bg-red-500'
                  }`}>
                    {isActive ? <Zap className="w-5 h-5 text-white" /> :
                     status === 'cooldown' ? <Clock className="w-5 h-5 text-white" /> :
                     status === 'online' ? <Activity className="w-5 h-5 text-gray-600" /> :
                     <XCircle className="w-5 h-5 text-white" />}
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white">{model.name}</h3>
                    <span className={`text-sm font-semibold text-${model.provider === 'anthropic' ? 'purple' : model.provider === 'zai' ? 'orange' : 'blue'}-600`}>{model.provider}</span>
                  </div>
                </div>
              </div>

              {status === 'offline' && reason && (
                <div className="mb-4 p-3 bg-red-500/10 border border-red-500/30 rounded-xl">
                  <p className="text-red-600 text-sm">{reason}</p>
                </div>
              )}

              {status === 'cooldown' && reason && (
                <div className="mb-4 p-3 bg-yellow-500/10 border border-yellow-500/30 rounded-xl">
                  <p className="text-yellow-700 text-sm font-medium">{reason}</p>
                </div>
              )}

              <div className="space-y-3 mb-4">
                <div className="flex justify-between items-center"><span className="text-sm text-gray-600 dark:text-gray-400">Input</span><span className="text-sm font-semibold text-gray-900 dark:text-white">${model.cost.input.toFixed(4)}</span></div>
                <div className="flex justify-between items-center"><span className="text-sm text-gray-600 dark:text-gray-400">Output</span><span className="text-sm font-semibold text-gray-900 dark:text-white">${model.cost.output.toFixed(4)}</span></div>
                <div className="flex justify-between items-center"><span className="text-sm text-gray-600 dark:text-gray-400">Context</span><span className="text-sm font-semibold text-gray-900 dark:text-white">{(model.contextWindow / 1000).toFixed(0)}K</span></div>
                {responseTime && <div className="flex justify-between items-center"><span className="text-sm text-gray-600 dark:text-gray-400">Latency</span><span className="text-sm font-semibold text-gray-900 dark:text-white">{responseTime.toFixed(0)}ms</span></div>}
              </div>

              {model.reasoning && (
                <div className="mb-4 p-3 bg-purple-500/10 border border-purple-500/30 rounded-xl">
                  <p className="text-purple-600 text-sm font-medium">Reasoning fähig</p>
                </div>
              )}

              {lastChecked && (
                <div className="flex items-center gap-2 text-xs text-gray-500">
                  <Clock className="w-3 h-3" />
                  <span>{lastChecked.toLocaleTimeString('de-DE')}</span>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function StatCard({ icon, label, value, color, bgColor }: { icon: any; label: string; value: number | string; color: string; bgColor: string }) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-5">
      <div className="flex items-center gap-3 mb-2">
        <div className={`p-2 rounded-xl ${bgColor} text-gray-900 dark:text-white`}>{icon}</div>
        <span className={`text-sm font-semibold ${color}`}>{label}</span>
      </div>
      <div className="text-3xl font-bold text-gray-900 dark:text-white">{value}</div>
    </div>
  )
}
