import { NextRequest, NextResponse } from 'next/server'
import { captureScreenshot } from '@/lib/screenshot-service'
import { saveScreenshot, getLatestScreenshot } from '@/lib/db/screenshots'

export async function POST(request: NextRequest) {
  try {
    const { siteId, url } = await request.json()

    if (!siteId || !url) {
      return NextResponse.json(
        { error: 'siteId and url are required' },
        { status: 400 }
      )
    }

    // Capture screenshot
    const screenshotResult = await captureScreenshot({
      siteId,
      url,
      fullPage: false,
      waitUntil: 'networkidle'
    })

    // Save to database
    const screenshot = await saveScreenshot({
      siteId,
      url,
      filePath: screenshotResult.filePath,
      width: screenshotResult.width,
      height: screenshotResult.height,
      metadata: {
        capturedAt: screenshotResult.timestamp
      }
    })

    return NextResponse.json({
      success: true,
      screenshot: {
        id: screenshot._id,
        filePath: screenshot.filePath,
        capturedAt: screenshot.capturedAt,
        width: screenshot.width,
        height: screenshot.height
      }
    })
  } catch (error) {
    console.error('Screenshot capture error:', error)
    return NextResponse.json(
      { error: 'Failed to capture screenshot' },
      { status: 500 }
    )
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const siteId = searchParams.get('siteId')

    if (!siteId) {
      return NextResponse.json(
        { error: 'siteId is required' },
        { status: 400 }
      )
    }

    // Get latest screenshot
    const screenshot = await getLatestScreenshot(siteId)

    if (!screenshot) {
      return NextResponse.json(
        { error: 'No screenshot found' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      success: true,
      screenshot: {
        id: screenshot._id,
        filePath: screenshot.filePath,
        capturedAt: screenshot.capturedAt,
        width: screenshot.width,
        height: screenshot.height
      }
    })
  } catch (error) {
    console.error('Error fetching screenshot:', error)
    return NextResponse.json(
      { error: 'Failed to fetch screenshot' },
      { status: 500 }
    )
  }
}
