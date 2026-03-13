import { NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  try {
    const { url } = await request.json()

    if (!url) {
      return NextResponse.json(
        { error: "URL is required" },
        { status: 400 }
      )
    }

    const startTime = Date.now()
    
    try {
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 10000) // 10 second timeout

      const response = await fetch(url, {
        method: "HEAD", // Use HEAD for faster checks
        signal: controller.signal,
        headers: {
          "User-Agent": "UptimeGuard/1.0 Monitoring Bot"
        }
      })

      clearTimeout(timeoutId)
      
      const responseTime = Date.now() - startTime

      return NextResponse.json({
        url,
        status: response.status,
        statusText: response.statusText,
        responseTime,
        checkedAt: new Date().toISOString(),
        isUp: response.status >= 200 && response.status < 400
      })
    } catch (fetchError) {
      const responseTime = Date.now() - startTime
      
      // Handle specific error types
      let errorMessage = "Unknown error"
      let status = 0
      
      if (fetchError instanceof Error) {
        if (fetchError.name === "AbortError") {
          errorMessage = "Request timeout (10s)"
          status = 408 // Request Timeout
        } else if (fetchError.message.includes("ENOTFOUND")) {
          errorMessage = "DNS lookup failed"
          status = 0
        } else if (fetchError.message.includes("ECONNREFUSED")) {
          errorMessage = "Connection refused"
          status = 0
        } else {
          errorMessage = fetchError.message
        }
      }

      return NextResponse.json({
        url,
        status,
        statusText: "Error",
        responseTime,
        error: errorMessage,
        checkedAt: new Date().toISOString(),
        isUp: false
      })
    }
  } catch (error) {
    return NextResponse.json(
      { error: "Invalid request body" },
      { status: 400 }
    )
  }
}

// GET endpoint for simple health check
export async function GET() {
  return NextResponse.json({
    status: "ok",
    service: "UptimeGuard Monitoring API",
    timestamp: new Date().toISOString()
  })
}
