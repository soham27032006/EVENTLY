import { useState, useEffect, useCallback } from 'react'
import { api } from '../services/api.js'

export function useEvent(idOrSlug) {
  const [data, setData]       = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState(null)

  const fetch = useCallback(async () => {
    if (!idOrSlug) return
    setLoading(true)
    setError(null)
    const res = await api.events.get(idOrSlug)
    if (res.error) {
      setError(res.error)
    } else {
      setData(res.data)
    }
    setLoading(false)
  }, [idOrSlug])

  useEffect(() => { fetch() }, [fetch])

  return { data, loading, error, refetch: fetch }
}
