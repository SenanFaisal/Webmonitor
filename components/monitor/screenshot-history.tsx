'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { format } from 'date-fns'
import { Skeleton } from '@/components/ui/skeleton'

interface Screenshot {
  id: string
  filePath: string
  capturedAt: string
  width: number
  height: number
  fileSize?: number
}

interface ScreenshotHistoryProps {
  siteId: string
  limit?: number
}

export function ScreenshotHistory({ siteId, limit = 10 }: ScreenshotHistoryProps) {
  const [screenshots, setScreenshots] = useState<Screenshot[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchScreenshots = async () => {
      try {
        const response = await fetch(`/api/screenshots/history?siteId=${siteId}&limit=${limit}`)
        const data = await response.json()

        if (data.success) {
          setScreenshots(data.data)
        } else {
          setError(data.error || 'Failed to fetch screenshots')
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred')
      } finally {
        setLoading(false)
      }
    }

    fetchScreenshots()
  }, [siteId, limit])

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Screenshot History</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <Skeleton key={i} className="h-32 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Screenshot History</CardTitle>
        <CardDescription>Website snapshots over time</CardDescription>
      </CardHeader>
      <CardContent>
        {error && (
          <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {screenshots.length === 0 ? (
          <p className="text-sm text-gray-500">No screenshots yet</p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {screenshots.map(screenshot => (
              <div
                key={screenshot.id}
                className="overflow-hidden rounded-lg border border-gray-200 hover:shadow-md transition-shadow"
              >
                <div className="relative aspect-video bg-gray-100">
                  <Image
                    src={screenshot.filePath}
                    alt="Website screenshot"
                    fill
                    className="object-cover"
                    unoptimized
                  />
                </div>
                <div className="p-3">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-medium text-gray-600">
                      {format(new Date(screenshot.capturedAt), 'MMM dd, HH:mm')}
                    </span>
                    <Badge variant="outline" className="text-xs">
                      {screenshot.width}x{screenshot.height}
                    </Badge>
                  </div>
                  {screenshot.fileSize && (
                    <p className="text-xs text-gray-500">
                      {(screenshot.fileSize / 1024 / 1024).toFixed(2)} MB
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
