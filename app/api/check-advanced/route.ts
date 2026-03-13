import { NextRequest, NextResponse } from "next/server"
import { runAllChecks } from "@/lib/db/checks"
import { logCheckResult } from "@/lib/db/incidents"

export async function POST(request: NextRequest) {
  try {
    const { url, siteId, siteName } = await request.json()

    if (!url || !siteId || !siteName) {
      return NextResponse.json(
        { error: "url, siteId, and siteName are required" },
        { status: 400 }
      )
    }

    // Run all checks (DNS, SSL, HTTP, Ping)
    const checks = await runAllChecks(url)

    // Log the results to database
    const result = await logCheckResult(siteId, url, siteName, checks)

    // Determine overall status
    const hasFailedCheck = checks.some(check => check.status === 'down')
    const overallStatus = hasFailedCheck ? 'down' : 'up'

    return NextResponse.json({
      siteId,
      url,
      status: overallStatus,
      checks: checks.map(check => ({
        type: check.type,
        status: check.status,
        responseTime: check.responseTime,
        error: check.error,
        details: check.details
      })),
      incident: result.incident ? {
        id: (result.incident._id as any)?.toString?.(),
        status: result.incident.status,
        severity: result.incident.severity,
        summary: result.incident.summary,
        startTime: result.incident.startTime,
        activeIncident: !result.incident.endTime
      } : null,
      checkedAt: new Date().toISOString()
    })
  } catch (error) {
    console.error("Advanced check error:", error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Advanced check failed" },
      { status: 500 }
    )
  }
}
