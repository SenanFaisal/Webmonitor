import { NextRequest, NextResponse } from "next/server"
import { getAllIncidents, getActiveIncidents, getIncidentStats } from "@/lib/db/incidents"

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const filter = searchParams.get('filter') || 'all' // all, active, resolved
    const limit = parseInt(searchParams.get('limit') || '100')
    const skip = parseInt(searchParams.get('skip') || '0')

    let incidents

    if (filter === 'active') {
      incidents = await getActiveIncidents()
    } else {
      incidents = await getAllIncidents(limit, skip)
    }

    const stats = await getIncidentStats()

    return NextResponse.json({
      incidents: incidents.map((incident: any) => ({
        id: (incident._id as any)?.toString?.() || incident.id,
        siteId: incident.siteId,
        url: incident.url,
        siteName: incident.siteName,
        status: incident.status,
        severity: incident.severity,
        summary: incident.summary,
        startTime: incident.startTime,
        endTime: incident.endTime,
        resolution: incident.resolution,
        checkCount: incident.checks.length,
        checks: incident.checks.slice(-5).map((check: any) => ({
          type: check.type,
          status: check.status,
          responseTime: check.responseTime,
          error: check.error,
          timestamp: check.timestamp
        })),
        activeIncident: !incident.endTime,
        createdAt: incident.createdAt
      })),
      stats,
      filter,
      pagination: { limit, skip }
    })
  } catch (error) {
    console.error("Get all incidents error:", error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to fetch incidents" },
      { status: 500 }
    )
  }
}
