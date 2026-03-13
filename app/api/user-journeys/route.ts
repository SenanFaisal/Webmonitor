import { NextRequest, NextResponse } from 'next/server'
import { UserJourneyModel, UserJourneyResultModel } from '@/lib/db/models'
import { connectDB } from '@/lib/db/connection'
import { executeUserJourney } from '@/lib/screenshot-service'

// Create a new user journey
export async function POST(request: NextRequest) {
  try {
    await connectDB()

    const { siteId, url, name, description, steps } = await request.json()

    if (!siteId || !url || !name || !steps) {
      return NextResponse.json(
        { error: 'siteId, url, name, and steps are required' },
        { status: 400 }
      )
    }

    const journey = new UserJourneyModel({
      siteId,
      url,
      name,
      description,
      steps,
      isActive: true
    })

    const saved = await journey.save()

    return NextResponse.json({
      success: true,
      journey: {
        id: saved._id,
        name: saved.name,
        siteId: saved.siteId,
        steps: saved.steps.length,
        isActive: saved.isActive
      }
    })
  } catch (error) {
    console.error('Error creating user journey:', error)
    return NextResponse.json(
      { error: 'Failed to create user journey' },
      { status: 500 }
    )
  }
}

// Get user journeys for a site
export async function GET(request: NextRequest) {
  try {
    await connectDB()

    const { searchParams } = new URL(request.url)
    const siteId = searchParams.get('siteId')

    if (!siteId) {
      return NextResponse.json(
        { error: 'siteId is required' },
        { status: 400 }
      )
    }

    const journeys = await UserJourneyModel.find({ siteId }).exec()

    return NextResponse.json({
      success: true,
      count: journeys.length,
      journeys: journeys.map(j => ({
        id: j._id,
        name: j.name,
        description: j.description,
        steps: j.steps.length,
        isActive: j.isActive
      }))
    })
  } catch (error) {
    console.error('Error fetching user journeys:', error)
    return NextResponse.json(
      { error: 'Failed to fetch user journeys' },
      { status: 500 }
    )
  }
}
