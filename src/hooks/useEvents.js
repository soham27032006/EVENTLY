import { useState, useEffect, useCallback } from 'react'
import { api } from '../services/api.js'

export function useEvents(params = {}) {
  const [data, setData]       = useState(null)
  const [meta, setMeta]       = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState(null)
  const key = JSON.stringify(params)

  const fetch = useCallback(async () => {
    setLoading(true)
    setError(null)
    const res = await api.events.list(params)
    if (res.error) {
      setError(res.error)
    } else {
      setData(res.data)
      setMeta(res.meta)
    }
    setLoading(false)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  useEffect(() => { fetch() }, [fetch])

  return { data, meta, loading, error, refetch: fetch }
}

export function useOrganizerEvents(organizerId, params = {}) {
  const [data, setData]       = useState(null)
  const [meta, setMeta]       = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState(null)
  const key = organizerId + JSON.stringify(params)

  const fetch = useCallback(async () => {
    if (!organizerId) return
    setLoading(true)
    setError(null)
    const res = await api.events.listByOrganizer(organizerId, params)
    if (res.error) {
      setError(res.error)
    } else {
      setData(res.data)
      setMeta(res.meta)
    }
    setLoading(false)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  useEffect(() => { fetch() }, [fetch])

  return { data, meta, loading, error, refetch: fetch }
}
