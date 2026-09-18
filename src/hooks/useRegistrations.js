import { useState, useEffect, useCallback } from 'react'
import { api } from '../services/api.js'

export function useRegistrationsByUser(userId, params = {}) {
  const [data, setData]       = useState(null)
  const [meta, setMeta]       = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState(null)

  const fetch = useCallback(async () => {
    if (!userId) return
    setLoading(true)
    setError(null)
    const res = await api.registrations.listByUser(userId, params)
    if (res.error) {
      setError(res.error)
    } else {
      setData(res.data)
      setMeta(res.meta)
    }
    setLoading(false)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, JSON.stringify(params)])

  useEffect(() => { fetch() }, [fetch])

  return { data, meta, loading, error, refetch: fetch }
}

export function useRegistrationsByEvent(eventId, params = {}) {
  const [data, setData]       = useState(null)
  const [meta, setMeta]       = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState(null)

  const fetch = useCallback(async () => {
    if (!eventId) return
    setLoading(true)
    setError(null)
    const res = await api.registrations.listByEvent(eventId, params)
    if (res.error) {
      setError(res.error)
    } else {
      setData(res.data)
      setMeta(res.meta)
    }
    setLoading(false)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventId, JSON.stringify(params)])

  useEffect(() => { fetch() }, [fetch])

  return { data, meta, loading, error, refetch: fetch }
}
