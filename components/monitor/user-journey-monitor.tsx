'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { CheckCircle, XCircle, Clock } from 'lucide-react'
import { format } from 'date-fns'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from 'sonner'

interface UserJourney {
  id: string
  name: string
  description?: string
  steps: number
  isActive: boolean
}

interface JourneyResult {
  id: string
  status: 'success' | 'failed'
  responseTime: number
  screenshotCount: number
  failedStep?: number
  executedAt: string
}

interface UserJourneyMonitorProps {
  siteId: string
}

export function UserJourneyMonitor({ siteId }: UserJourneyMonitorProps) {
  const [journeys, setJourneys] = useState<UserJourney[]>([])
  const [results, setResults] = useState<JourneyResult[]>([])
  const [loading, setLoading] = useState(true)
  const [executing, setExecuting] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchJourneys = async () => {
      try {
        const response = await fetch(`/api/user-journeys?siteId=${siteId}`)
        const data = await response.json()

        if (data.success) {
          setJourneys(data.journeys)
        } else {
          setError(data.error || 'Failed to fetch journeys')
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred')
      } finally {
        setLoading(false)
      }
    }

    fetchJourneys()
  }, [siteId])

  const executeJourney = async (journeyId: string) => {
    setExecuting(journeyId)
    try {
      const response = await fetch('/api/user-journeys/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ journeyId })
      })

      const data = await response.json()

      if (data.success) {
        setResults([data.result, ...results])
        toast.success('Journey executed successfully')
      } else {
        toast.error(data.error || 'Failed to execute journey')
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setExecuting(null)
    }
  }

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>User Journey Monitoring</CardTitle>
        </CardHeader>
        <CardContent>
          <Skeleton className="h-32 w-full" />
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>User Journey Monitoring</CardTitle>
        <CardDescription>Automated user workflow testing</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {error && (
          <div className="rounded-lg bg-yellow-50 p-3 text-sm text-yellow-700">
            {error}
          </div>
        )}

        {journeys.length === 0 ? (
          <p className="text-sm text-gray-500">No user journeys configured yet</p>
        ) : (
          <div className="space-y-4">
            <div className="space-y-3">
              {journeys.map(journey => (
                <div key={journey.id} className="flex items-center justify-between rounded-lg border p-3">
                  <div>
                    <p className="font-medium text-sm">{journey.name}</p>
                    <p className="text-xs text-gray-600">{journey.steps} steps</p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => executeJourney(journey.id)}
                    disabled={executing === journey.id}
                  >
                    {executing === journey.id ? 'Running...' : 'Execute'}
                  </Button>
                </div>
              ))}
            </div>

            {results.length > 0 && (
              <div className="space-y-3 border-t pt-4 mt-4">
                <h4 className="text-sm font-medium">Recent Results</h4>
                {results.slice(0, 5).map(result => (
                  <div key={result.id} className="flex items-center gap-3 rounded-lg bg-gray-50 p-3">
                    {result.status === 'success' ? (
                      <CheckCircle className="h-4 w-4 text-green-600" />
                    ) : (
                      <XCircle className="h-4 w-4 text-red-600" />
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-medium capitalize">
                          {result.status}
                        </span>
                        <span className="text-xs text-gray-600">{result.responseTime}ms</span>
                      </div>
                      <p className="text-xs text-gray-500">
                        {format(new Date(result.executedAt), 'MMM dd, HH:mm')}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
