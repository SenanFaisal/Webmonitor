"use client"

import { formatDistanceToNow, format } from 'date-fns'
import { AlertCircle, CheckCircle, AlertTriangle, Clock, Activity } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { cn } from '@/lib/utils'

interface Check {
  type: 'http' | 'dns' | 'ssl' | 'ping'
  status: 'up' | 'down'
  responseTime?: number
  error?: string
  details?: Record<string, any>
  timestamp?: string
}

interface IncidentTimelineItemProps {
  id: string
  siteName: string
  status: 'up' | 'down'
  severity: 'critical' | 'warning' | 'info'
  summary: string
  startTime: Date | string
  endTime?: Date | string
  resolution?: string
  checks: Check[]
  activeIncident: boolean
}

export function IncidentTimelineItem({
  id,
  siteName,
  status,
  severity,
  summary,
  startTime,
  endTime,
  resolution,
  checks,
  activeIncident
}: IncidentTimelineItemProps) {
  const start = new Date(startTime)
  const end = endTime ? new Date(endTime) : null

  const duration = end
    ? Math.round((end.getTime() - start.getTime()) / 1000 / 60)
    : Math.round((Date.now() - start.getTime()) / 1000 / 60)

  const getStatusIcon = () => {
    if (status === 'up') return <CheckCircle className="h-5 w-5 text-green-500" />
    if (severity === 'critical') return <AlertCircle className="h-5 w-5 text-red-500" />
    return <AlertTriangle className="h-5 w-5 text-yellow-500" />
  }

  const getSeverityColor = (sev: string) => {
    switch (sev) {
      case 'critical':
        return 'bg-red-100 text-red-800 border-red-300'
      case 'warning':
        return 'bg-yellow-100 text-yellow-800 border-yellow-300'
      default:
        return 'bg-blue-100 text-blue-800 border-blue-300'
    }
  }

  const failedChecks = checks.filter(c => c.status === 'down')
  const passedChecks = checks.filter(c => c.status === 'up')

  return (
    <div className="relative pl-8 pb-8">
      {/* Timeline line */}
      <div className="absolute left-2 top-6 h-full w-0.5 bg-gradient-to-b from-gray-300 to-gray-100" />

      {/* Timeline dot */}
      <div className="absolute -left-3 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-white border-2 border-gray-300">
        {getStatusIcon()}
      </div>

      <Card className={cn(
        'p-4 border',
        activeIncident && status === 'down' ? 'border-red-200 bg-red-50' : 'border-gray-200'
      )}>
        <div className="space-y-3">
          {/* Header */}
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1">
              <h3 className="font-semibold text-sm">{siteName}</h3>
              <p className="text-xs text-gray-600 mt-1">{summary}</p>
            </div>
            <div className="flex gap-1">
              <Badge variant="outline" className={getSeverityColor(severity)}>
                {severity}
              </Badge>
              {activeIncident && status === 'down' && (
                <Badge variant="destructive" className="animate-pulse">
                  Active
                </Badge>
              )}
              {end && !activeIncident && (
                <Badge variant="secondary">
                  Resolved
                </Badge>
              )}
            </div>
          </div>

          {/* Timeline info */}
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="flex items-center gap-1 text-gray-600">
              <Clock className="h-4 w-4" />
              <span>{format(start, 'MMM dd, HH:mm:ss')}</span>
            </div>
            <div className="flex items-center gap-1 text-gray-600">
              <Activity className="h-4 w-4" />
              <span>{duration}m {status === 'down' ? 'downtime' : 'issue'}</span>
            </div>
            {end && (
              <div className="text-xs text-gray-500">
                Ended: {format(end, 'HH:mm:ss')}
              </div>
            )}
            {resolution && (
              <div className="text-xs text-green-700 font-medium">
                ✓ {resolution}
              </div>
            )}
          </div>

          {/* Checks breakdown */}
          <div className="pt-2 border-t">
            <p className="text-xs font-medium mb-2 text-gray-700">
              Check Results ({passedChecks.length} passed, {failedChecks.length} failed)
            </p>
            <div className="grid grid-cols-2 gap-2">
              {checks.map((check, idx) => (
                <div
                  key={idx}
                  className={cn(
                    'p-2 rounded text-xs border',
                    check.status === 'up'
                      ? 'bg-green-50 border-green-200'
                      : 'bg-red-50 border-red-200'
                  )}
                >
                  <div className="flex items-center gap-1 mb-1">
                    <span className="font-medium capitalize">{check.type}</span>
                    <span className={check.status === 'up' ? 'text-green-700' : 'text-red-700'}>
                      {check.status === 'up' ? '✓' : '✗'}
                    </span>
                  </div>
                  {check.responseTime && (
                    <div className="text-gray-600">
                      {check.responseTime}ms
                    </div>
                  )}
                  {check.error && (
                    <div className="text-red-600 text-xs truncate">
                      {check.error}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </Card>
    </div>
  )
}
