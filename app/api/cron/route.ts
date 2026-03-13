import { NextRequest, NextResponse } from "next/server"

// This endpoint would be called by a cron job service (e.g., Vercel Cron, external cron service)
// To set up with Vercel Cron, add this to vercel.json:
// {
//   "crons": [{
//     "path": "/api/cron",
//     "schedule": "*/5 * * * *"
//   }]
// }

// In-memory sites store (would be from database in production)
// This is just a placeholder - real implementation would fetch from database
const getMonitoredSites = async () => {
  // In production, fetch from database
  return [
    { id: "1", url: "https://example.com", name: "Example.com" }
  ]
}

export async function GET(request: NextRequest) {
  // Verify cron secret in production
  const authHeader = request.headers.get("authorization")
  const cronSecret = process.env.CRON_SECRET
  
  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401 }
    )
  }

  try {
    const sites = await getMonitoredSites()
    const results = []

    for (const site of sites) {
      const startTime = Date.now()
      
      try {
        const controller = new AbortController()
        const timeoutId = setTimeout(() => controller.abort(), 10000)

        const response = await fetch(site.url, {
          method: "HEAD",
          signal: controller.signal,
          headers: {
            "User-Agent": "UptimeGuard/1.0 Monitoring Bot"
          }
        })

        clearTimeout(timeoutId)
        
        const responseTime = Date.now() - startTime
        const isUp = response.status >= 200 && response.status < 400

        results.push({
          siteId: site.id,
          siteName: site.name,
          url: site.url,
          status: response.status,
          responseTime,
          isUp,
          checkedAt: new Date().toISOString()
        })

        // If site is down, trigger alert (would save to database and send notifications)
        if (!isUp) {
          console.log(`[CRON] Site down: ${site.name} (${site.url}) - Status: ${response.status}`)
          // Here you would:
          // 1. Save to database
          // 2. Get alert settings
          // 3. Call alert API
        }
      } catch (error) {
        const responseTime = Date.now() - startTime
        
        results.push({
          siteId: site.id,
          siteName: site.name,
          url: site.url,
          status: 0,
          responseTime,
          isUp: false,
          error: error instanceof Error ? error.message : "Unknown error",
          checkedAt: new Date().toISOString()
        })

        console.log(`[CRON] Site error: ${site.name} (${site.url}) - Error: ${error}`)
      }
    }

    return NextResponse.json({
      success: true,
      checkedAt: new Date().toISOString(),
      sitesChecked: results.length,
      results
    })
  } catch (error) {
    console.error("[CRON] Error in monitoring cron:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}
