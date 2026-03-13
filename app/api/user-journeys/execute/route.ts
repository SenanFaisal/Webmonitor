import { NextRequest, NextResponse } from 'next/server'
import { UserJourneyModel, UserJourneyResultModel } from '@/lib/db/models'
import { connectDB } from '@/lib/db/connection'
import { executeUserJourney } from '@/lib/screenshot-service'

export async function POST(request: NextRequest) {
  try {
    await connectDB()

    const { journeyId } = await request.json()

    if (!journeyId) {
      return NextResponse.json(
        { error: 'journeyId is required' },
        { status: 400 }
      )
    }

    // Get the journey
    const journey = await UserJourneyModel.findById(journeyId)

    if (!journey) {
      return NextResponse.json(
        { error: 'Journey not found' },
        { status: 404 }
      )
    }

    if (!journey.isActive) {
      return NextResponse.json(
        { error: 'Journey is not active' },
        { status: 400 }
      )
    }

    // Execute the journey
    const result = await executeUserJourney(
      journey.siteId,
      journey.url,
      journey.steps as any
    )

    // Save result to database
    const journeyResult = new UserJourneyResultModel({
      journeyId: journey._id,
      siteId: journey.siteId,
      status: result.success ? 'success' : 'failed',
      responseTime: result.responseTime,
      failedStep: result.failedStep,
      failureReason: result.failureReason,
      screenshots: result.screenshots,
      executedAt: new Date()
    })

    const saved = await journeyResult.save()

    return NextResponse.json({
      success: true,
      result: {
        id: saved._id,
        status: saved.status,
        responseTime: saved.responseTime,
        screenshots: saved.screenshots,
        failedStep: saved.failedStep,
        failureReason: saved.failureReason,
        executedAt: saved.executedAt
      }
    })
  } catch (error) {
    console.error('Error executing user journey:', error)
    return NextResponse.json(
      { error: 'Failed to execute user journey' },
      { status: 500 }
    )
  }
}

// Get user journey results
export async function GET(request: NextRequest) {
  try {
    await connectDB()

    const { searchParams } = new URL(request.url)
    const journeyId = searchParams.get('journeyId')
    const siteId = searchParams.get('siteId')
    const limit = parseInt(searchParams.get('limit') || '50')
    const skip = parseInt(searchParams.get('skip') || '0')

    let query: any = {}

    if (journeyId) {
      query.journeyId = journeyId
    } else if (siteId) {
      query.siteId = siteId
    } else {
      return NextResponse.json(
        { error: 'Either journeyId or siteId is required' },
        { status: 400 }
      )
    }

    const results = await UserJourneyResultModel.find(query)
      .sort({ executedAt: -1 })
      .limit(limit)
      .skip(skip)
      .exec()

    return NextResponse.json({
      success: true,
      count: results.length,
      results: results.map(r => ({
        id: r._id,
        status: r.status,
        responseTime: r.responseTime,
        screenshotCount: r.screenshots.length,
        failedStep: r.failedStep,
        executedAt: r.executedAt
      }))
    })
  } catch (error) {
    console.error('Error fetching journey results:', error)
    return NextResponse.json(
      { error: 'Failed to fetch journey results' },
      { status: 500 }
    )
  }
}
