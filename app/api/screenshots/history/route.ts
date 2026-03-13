import { NextRequest, NextResponse } from 'next/server'
import { getScreenshotHistory, getScreenshotComparisons } from '@/lib/db/screenshots'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const siteId = searchParams.get('siteId')
    const type = searchParams.get('type') || 'history' // 'history' or 'comparisons'
    const limit = parseInt(searchParams.get('limit') || '50')
    const skip = parseInt(searchParams.get('skip') || '0')

    if (!siteId) {
      return NextResponse.json(
        { error: 'siteId is required' },
        { status: 400 }
      )
    }

    let data

    if (type === 'comparisons') {
      data = await getScreenshotComparisons(siteId, limit, skip)
    } else {
      data = await getScreenshotHistory(siteId, limit, skip)
    }

    return NextResponse.json({
      success: true,
      type,
      count: data.length,
      data: data.map(item => ({
        id: item._id,
        ...(type === 'comparisons'
          ? {
              beforeScreenshotId: item.beforeScreenshotId,
              afterScreenshotId: item.afterScreenshotId,
              differencePercentage: item.differencePercentage,
              changeType: item.changeType,
              description: item.description,
              createdAt: item.createdAt
            }
          : {
              filePath: item.filePath,
              capturedAt: item.capturedAt,
              width: item.width,
              height: item.height,
              fileSize: item.fileSize
            })
      }))
    })
  } catch (error) {
    console.error('Error fetching screenshot data:', error)
    return NextResponse.json(
      { error: 'Failed to fetch screenshot data' },
      { status: 500 }
    )
  }
}
