import { NextRequest, NextResponse } from "next/server"
import { getIncidentsForSite, getIncidentStats } from "@/lib/db/incidents"

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const siteId = searchParams.get('siteId')
    const limit = parseInt(searchParams.get('limit') || '50')
    const skip = parseInt(searchParams.get('skip') || '0')

    if (!siteId) {
      return NextResponse.json(
        { error: "siteId is required" },
        { status: 400 }
      )
    }

    const incidents = await getIncidentsForSite(siteId, limit, skip)
    const stats = await getIncidentStats(siteId)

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
        checks: incident.checks.map((check: any) => ({
          type: check.type,
          status: check.status,
          responseTime: check.responseTime,
          error: check.error,
          details: check.details,
          timestamp: check.timestamp
        })),
        activeIncident: !incident.endTime,
        createdAt: incident.createdAt,
        updatedAt: incident.updatedAt
      })),
      stats,
      pagination: { limit, skip, total: incidents.length }
    })
  } catch (error) {
    console.error("Get incidents error:", error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to fetch incidents" },
      { status: 500 }
    )
  }
}
