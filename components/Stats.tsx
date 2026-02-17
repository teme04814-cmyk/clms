"use client"

import { useEffect, useState } from "react"
import { analyticsApi } from "@/lib/api/django-client"

type Stats = {
  licensed_contractors?: number
  professionals?: number
  digital_approval_percent?: number
  online_access?: string
}

export default function Stats() {
  const [stats, setStats] = useState<Stats | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let mounted = true
    analyticsApi
      .getStatistics()
      .then((data: any) => {
        if (mounted) setStats(data)
      })
      .catch((e) => {
        console.warn('Failed to load stats:', e)
      })
      .finally(() => mounted && setLoading(false))

    return () => {
      mounted = false
    }
  }, [])

  const format = (n?: number) => {
    if (n === undefined || n === null) return "—"
    // show rounded thousands with + for large numbers
    if (n >= 1000) return `${Math.round(n).toLocaleString()}+`
    return String(n)
  }

  if (loading || !stats) {
    // render lightweight placeholders while loading
    return (
      <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
        {[
          { value: "10,000+", label: "Licensed Contractors" },
          { value: "5,000+", label: "Professionals" },
          { value: "98%", label: "Digital Approval" },
          { value: "24/7", label: "Online Access" },
        ].map((stat, i) => (
          <div key={i} className="text-center">
            <div className="text-3xl md:text-4xl font-bold text-primary mb-2">{stat.value}</div>
            <div className="text-sm text-muted-foreground">{stat.label}</div>
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
      <div className="text-center">
        <div className="text-3xl md:text-4xl font-bold text-primary mb-2">{format(stats.licensed_contractors)}</div>
        <div className="text-sm text-muted-foreground">Licensed Contractors</div>
      </div>

      <div className="text-center">
        <div className="text-3xl md:text-4xl font-bold text-primary mb-2">{format(stats.professionals)}</div>
        <div className="text-sm text-muted-foreground">Professionals</div>
      </div>

      <div className="text-center">
        <div className="text-3xl md:text-4xl font-bold text-primary mb-2">{stats.digital_approval_percent ?? '—'}%</div>
        <div className="text-sm text-muted-foreground">Digital Approval</div>
      </div>

      <div className="text-center">
        <div className="text-3xl md:text-4xl font-bold text-primary mb-2">{stats.online_access || '24/7'}</div>
        <div className="text-sm text-muted-foreground">Online Access</div>
      </div>
    </div>
  )
}
