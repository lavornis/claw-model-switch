'use client'

import { useState, useEffect, useCallback, useRef } from 'react'

interface UseSWROptions<T> {
  fetcher: () => Promise<T>
  dedupingInterval?: number
  refreshInterval?: number
  onSuccess?: (data: T) => void
  onError?: (error: Error) => void
}

interface UseSWRResult<T> {
  data: T | null
  error: Error | null
  loading: boolean
  revalidate: () => Promise<void>
}

// Simple SWR-like hook for client-side data fetching
export function useSWR<T>({
  fetcher,
  dedupingInterval = 2000,
  refreshInterval = 30000,
  onSuccess,
  onError
}: UseSWROptions<T>): UseSWRResult<T> {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<Error | null>(null)
  const [loading, setLoading] = useState(true)

  const lastFetchTime = useRef(0)
  const mounted = useRef(true)

  const fetchData = useCallback(async (force = false) => {
    const now = Date.now()

    // Skip if deduping interval hasn't passed (unless forced)
    if (!force && now - lastFetchTime.current < dedupingInterval) {
      return
    }

    try {
      setLoading(true)
      lastFetchTime.current = now
      const result = await fetcher()

      if (mounted.current) {
        setData(result)
        setError(null)
        onSuccess?.(result)
      }
    } catch (err) {
      if (mounted.current) {
        setError(err instanceof Error ? err : new Error('Unknown error'))
        onError?.(err instanceof Error ? err : new Error('Unknown error'))
      }
    } finally {
      if (mounted.current) {
        setLoading(false)
      }
    }
  }, [fetcher, dedupingInterval, onSuccess, onError])

  const revalidate = useCallback(async () => {
    await fetchData(true)
  }, [fetchData])

  useEffect(() => {
    mounted.current = true
    fetchData()

    if (refreshInterval > 0) {
      const interval = setInterval(() => fetchData(), refreshInterval)
      return () => {
        clearInterval(interval)
        mounted.current = false
      }
    }
  }, [])

  return { data, error, loading, revalidate }
}

// Debounce hook for preventing rapid re-renders
export function useDebounce<T>(value: T, delay: number = 300): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value)

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value)
    }, delay)

    return () => {
      clearTimeout(handler)
    }
  }, [value, delay])

  return debouncedValue
}

// Throttle hook for limiting function calls
export function useThrottle<T extends (...args: any[]) => any>(
  func: T,
  limit: number = 300
): T {
  const lastRan = useRef(Date.now())

  return useCallback(
    (...args: Parameters<T>) => {
      const now = Date.now()
      if (now - lastRan.current >= limit) {
        func(...args)
        lastRan.current = now
      }
    },
    [func, limit]
  ) as T
}
