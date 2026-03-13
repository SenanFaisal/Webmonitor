'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { AlertCircle, TrendingUp, Zap } from 'lucide-react'
import { format } from 'date-fns'
import { Skeleton } from '@/components/ui/skeleton'

interface Prediction {
  id: string
  siteId: string
  predictedStatus: 'up' | 'down' | 'degraded'
  confidence: number
  reason: string
  predictionTime: string
  baseMetrics: {
    availabilityScore: number
    avgResponseTime: number
    incidentFrequency: number
    lastIncident?: string
  }
}

interface UptimePredictionProps {
  siteId: string
}

export function UptimePrediction({ siteId }: UptimePredictionProps) {
  const [prediction, setPrediction] = useState<Prediction | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchPrediction = async () => {
      try {
        const response = await fetch(`/api/predictions?siteId=${siteId}&limit=1`)
        const data = await response.json()

        if (data.success && data.predictions.length > 0) {
          setPrediction(data.predictions[0])
        } else {
          setError('No prediction available')
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to fetch prediction')
      } finally {
        setLoading(false)
      }
    }

    fetchPrediction()
  }, [siteId])

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>AI Downtime Prediction</CardTitle>
        </CardHeader>
        <CardContent>
          <Skeleton className="h-32 w-full" />
        </CardContent>
      </Card>
    )
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>AI Downtime Prediction</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-lg bg-yellow-50 p-3 text-sm text-yellow-700">
            {error}
          </div>
        </CardContent>
      </Card>
    )
  }

  if (!prediction) {
    return null
  }

  const statusColors = {
    up: 'bg-green-100 text-green-800',
    down: 'bg-red-100 text-red-800',
    degraded: 'bg-yellow-100 text-yellow-800'
  }

  const statusIcons = {
    up: <TrendingUp className="h-4 w-4" />,
    down: <AlertCircle className="h-4 w-4" />,
    degraded: <Zap className="h-4 w-4" />
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>AI Downtime Prediction</CardTitle>
        <CardDescription>
          Predicted for next 24 hours • {format(new Date(prediction.predictionTime), 'MMM dd, HH:mm')}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium">Predicted Status</span>
            <Badge className={`${statusColors[prediction.predictedStatus]} border-0`}>
              <span className="mr-2">{statusIcons[prediction.predictedStatus]}</span>
              {prediction.predictedStatus.charAt(0).toUpperCase() + prediction.predictedStatus.slice(1)}
            </Badge>
          </div>
          <p className="text-sm text-gray-600">{prediction.reason}</p>
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium">Confidence Level</span>
            <span className="text-sm font-bold">{prediction.confidence}%</span>
          </div>
          <Progress value={prediction.confidence} className="h-2" />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="rounded-lg bg-gray-50 p-3">
            <p className="text-xs text-gray-600">Availability</p>
            <p className="mt-1 text-lg font-bold">
              {prediction.baseMetrics.availabilityScore.toFixed(1)}%
            </p>
          </div>
          <div className="rounded-lg bg-gray-50 p-3">
            <p className="text-xs text-gray-600">Avg Response Time</p>
            <p className="mt-1 text-lg font-bold">
              {prediction.baseMetrics.avgResponseTime.toFixed(0)}ms
            </p>
          </div>
          <div className="rounded-lg bg-gray-50 p-3">
            <p className="text-xs text-gray-600">Incident Frequency</p>
            <p className="mt-1 text-lg font-bold">
              {prediction.baseMetrics.incidentFrequency.toFixed(1)}/day
            </p>
          </div>
          <div className="rounded-lg bg-gray-50 p-3">
            <p className="text-xs text-gray-600">Last Incident</p>
            <p className="mt-1 text-sm font-bold">
              {prediction.baseMetrics.lastIncident
                ? format(new Date(prediction.baseMetrics.lastIncident), 'MMM dd')
                : 'None'}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
