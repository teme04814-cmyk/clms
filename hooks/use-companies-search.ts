import { useEffect, useState } from "react"
import { companiesApi } from "@/lib/api/django-client"

export function useCompaniesSearch(initialQuery = "") {
  const [query, setQuery] = useState(initialQuery)
  const [results, setResults] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const ctrl = new AbortController()
    const run = async () => {
      const q = query.trim()
      if (q.length < 2) {
        setResults([])
        return
      }
      setLoading(true)
      setError(null)
      try {
        const res = await companiesApi.search(q)
        if (!ctrl.signal.aborted) setResults(Array.isArray(res) ? res : [])
      } catch (e: any) {
        if (!ctrl.signal.aborted) setError(e?.message || "Search failed")
      } finally {
        if (!ctrl.signal.aborted) setLoading(false)
      }
    }
    run()
    return () => ctrl.abort()
  }, [query])

  return { query, setQuery, results, loading, error }
}
