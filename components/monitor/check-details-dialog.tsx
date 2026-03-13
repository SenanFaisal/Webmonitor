"use client"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Globe, Clock, AlertTriangle, CheckCircle } from 'lucide-react'

interface CheckDetail {
  type: 'http' | 'dns' | 'ssl' | 'ping'
  status: 'up' | 'down'
  responseTime?: number
  statusCode?: number
  error?: string
  details?: Record<string, any>
  timestamp?: string
}

interface CheckDetailsDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  checks: CheckDetail[]
  siteName: string
}

export function CheckDetailsDialog({
  open,
  onOpenChange,
  checks,
  siteName
}: CheckDetailsDialogProps) {
  const getCheckIcon = (type: string) => {
    switch (type) {
      case 'http':
        return <Globe className="h-4 w-4" />
      case 'dns':
        return <Globe className="h-4 w-4" />
      case 'ssl':
        return <AlertTriangle className="h-4 w-4" />
      case 'ping':
        return <Clock className="h-4 w-4" />
      default:
        return <CheckCircle className="h-4 w-4" />
    }
  }

  const getCheckDescription = (type: string) => {
    switch (type) {
      case 'http':
        return 'HTTP Status Check - Verifies the server responds with valid HTTP status codes'
      case 'dns':
        return 'DNS Resolution Check - Verifies the domain name resolves to valid IP addresses'
      case 'ssl':
        return 'SSL Certificate Check - Verifies the SSL certificate is valid and not expired'
      case 'ping':
        return 'Ping Check - Verifies basic connectivity to the server'
      default:
        return 'Unknown check type'
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <AlertDialogHeader>
          <AlertDialogTitle>Check Details for {siteName}</AlertDialogTitle>
          <AlertDialogDescription>
            Detailed results of all monitoring checks performed
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="space-y-4 py-4">
          {checks.map((check, idx) => (
            <Card key={idx} className="p-4 space-y-3">
              {/* Check Header */}
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2">
                  {getCheckIcon(check.type)}
                  <div>
                    <h4 className="font-semibold capitalize">{check.type} Check</h4>
                    <p className="text-xs text-gray-600">
                      {getCheckDescription(check.type)}
                    </p>
                  </div>
                </div>
                <Badge variant={check.status === 'up' ? 'default' : 'destructive'}>
                  {check.status === 'up' ? 'Passed' : 'Failed'}
                </Badge>
              </div>

              {/* Metrics */}
              <div className="grid grid-cols-2 gap-2 text-sm">
                {check.responseTime !== undefined && (
                  <div>
                    <p className="text-gray-600">Response Time</p>
                    <p className="font-medium">{check.responseTime}ms</p>
                  </div>
                )}
                {check.statusCode !== undefined && (
                  <div>
                    <p className="text-gray-600">Status Code</p>
                    <p className="font-medium">{check.statusCode}</p>
                  </div>
                )}
              </div>

              {/* Error */}
              {check.error && (
                <div className="bg-red-50 border border-red-200 rounded p-2">
                  <p className="text-xs text-red-800 font-medium">Error:</p>
                  <p className="text-xs text-red-700">{check.error}</p>
                </div>
              )}

              {/* Details */}
              {check.details && Object.keys(check.details).length > 0 && (
                <div className="bg-gray-50 rounded p-2 space-y-1">
                  <p className="text-xs font-medium text-gray-700">Details:</p>
                  {Object.entries(check.details).map(([key, value]) => (
                    <div key={key} className="text-xs text-gray-600">
                      <span className="font-medium capitalize">{key}:</span>{' '}
                      {typeof value === 'object'
                        ? JSON.stringify(value)
                        : String(value).length > 50
                          ? String(value).substring(0, 50) + '...'
                          : String(value)}
                    </div>
                  ))}
                </div>
              )}

              {/* Timestamp */}
              {check.timestamp && (
                <p className="text-xs text-gray-500">
                  Checked: {new Date(check.timestamp).toLocaleString()}
                </p>
              )}
            </Card>
          ))}
        </div>

        <div className="flex justify-end gap-2 pt-4 border-t">
          <AlertDialogCancel>Close</AlertDialogCancel>
          <AlertDialogAction>Done</AlertDialogAction>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  )
}
