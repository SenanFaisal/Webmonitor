"use client"

import { useState, useEffect } from 'react'
import { IncidentTimelineItem } from './incident-timeline-item'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { AlertCircle, Activity } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'

interface Check {
  type: 'http' | 'dns' | 'ssl' | 'ping'
  status: 'up' | 'down'
  responseTime?: number
  error?: string
  details?: Record<string, any>
  timestamp?: string
}

interface Incident {
  id: string
  siteId: string
  siteName: string
  url: string
  status: 'up' | 'down'
  severity: 'critical' | 'warning' | 'info'
  summary: string
  startTime: string | Date
  endTime?: string | Date
  resolution?: string
  checkCount: number
  checks: Check[]
  activeIncident: boolean
  createdAt: string | Date
}

interface IncidentStats {
  totalIncidents: number
  activeIncidents: number
  resolvedIncidents: number
  criticalCount: number
  averageDowntime: number
}

interface IncidentTimelineProps {
  siteId: string
  siteName: string
}

export function IncidentTimeline({ siteId, siteName }: IncidentTimelineProps) {
  const [incidents, setIncidents] = useState<Incident[]>([])
  const [stats, setStats] = useState<IncidentStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadIncidents = async () => {
    try {
      setLoading(true)
      setError(null)

      const response = await fetch(
        `/api/incidents/sites?siteId=${siteId}&limit=50&skip=0`
      )

      if (!response.ok) {
        throw new Error('Failed to load incidents')
      }

      const data = await response.json()
      setIncidents(data.incidents)
      setStats(data.stats)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load incidents')
      console.error('Error loading incidents:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadIncidents()
    // Refresh incidents every 30 seconds
    const interval = setInterval(loadIncidents, 30000)
    return () => clearInterval(interval)
  }, [siteId])

  if (loading) {
    return (
      <Card className="p-6">
        <div className="space-y-4">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <Card className="p-3">
            <p className="text-xs text-gray-600">Total Incidents</p>
            <p className="text-xl font-bold">{stats.totalIncidents}</p>
          </Card>
          <Card className="p-3">
            <p className="text-xs text-gray-600">Active</p>
            <p className={`text-xl font-bold ${stats.activeIncidents > 0 ? 'text-red-600' : 'text-green-600'}`}>
              {stats.activeIncidents}
            </p>
          </Card>
          <Card className="p-3">
            <p className="text-xs text-gray-600">Resolved</p>
            <p className="text-xl font-bold text-green-600">{stats.resolvedIncidents}</p>
          </Card>
          <Card className="p-3">
            <p className="text-xs text-gray-600">Critical</p>
            <p className="text-xl font-bold text-orange-600">{stats.criticalCount}</p>
          </Card>
          <Card className="p-3">
            <p className="text-xs text-gray-600">Avg Downtime</p>
            <p className="text-xl font-bold">{stats.averageDowntime}m</p>
          </Card>
        </div>
      )}

      {/* Error State */}
      {error && (
        <Card className="p-4 bg-red-50 border-red-200">
          <div className="flex items-start gap-2">
            <AlertCircle className="h-5 w-5 text-red-600 mt-0.5" />
            <div className="flex-1">
              <p className="text-red-900 font-medium">Error Loading Timeline</p>
              <p className="text-red-700 text-sm">{error}</p>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={loadIncidents}
              className="text-red-600 border-red-300"
            >
              Retry
            </Button>
          </div>
        </Card>
      )}

      {/* Empty State */}
      {incidents.length === 0 && !error && (
        <Card className="p-8 text-center">
          <div className="space-y-3">
            <p className="text-gray-600 font-medium">No Incidents</p>
            <p className="text-sm text-gray-500">
              Great! {siteName} has been running smoothly with no incidents recorded.
            </p>
          </div>
        </Card>
      )}

      {/* Timeline */}
      {incidents.length > 0 && (
        <Card className="p-6">
          <h3 className="font-semibold mb-4">Incident History</h3>
          <div>
            {incidents.map((incident) => (
              <IncidentTimelineItem
                key={incident.id}
                id={incident.id}
                siteName={incident.siteName}
                status={incident.status}
                severity={incident.severity}
                summary={incident.summary}
                startTime={incident.startTime}
                endTime={incident.endTime}
                resolution={incident.resolution}
                checks={incident.checks}
                activeIncident={incident.activeIncident}
              />
            ))}
          </div>
        </Card>
      )}
    </div>
  )
}
