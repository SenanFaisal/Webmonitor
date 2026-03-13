import { NextRequest, NextResponse } from 'next/server'
import { generateUptimePrediction, getPredictionsForSite, getLatestPredictions } from '@/lib/prediction-service'

export async function POST(request: NextRequest) {
  try {
    const { siteId, url, useAI } = await request.json()

    if (!siteId || !url) {
      return NextResponse.json(
        { error: 'siteId and url are required' },
        { status: 400 }
      )
    }

    const prediction = await generateUptimePrediction({
      siteId,
      url,
      useAI: useAI ?? false
    })

    return NextResponse.json({
      success: true,
      prediction: {
        id: prediction._id,
        predictedStatus: prediction.predictedStatus,
        confidence: prediction.confidence,
        reason: prediction.reason,
        predictionTime: prediction.predictionTime,
        baseMetrics: prediction.baseMetrics
      }
    })
  } catch (error) {
    console.error('Prediction error:', error)
    return NextResponse.json(
      { error: 'Failed to generate prediction' },
      { status: 500 }
    )
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const siteId = searchParams.get('siteId')
    const type = searchParams.get('type') || 'latest' // 'latest' or 'all'
    const limit = parseInt(searchParams.get('limit') || '50')

    let predictions

    if (type === 'latest' && !siteId) {
      predictions = await getLatestPredictions()
    } else if (siteId) {
      predictions = await getPredictionsForSite(siteId, limit)
    } else {
      return NextResponse.json(
        { error: 'Either type=latest or siteId is required' },
        { status: 400 }
      )
    }

    return NextResponse.json({
      success: true,
      count: predictions.length,
      predictions: predictions.map(p => ({
        id: p._id,
        siteId: p.siteId,
        url: p.url,
        predictedStatus: p.predictedStatus,
        confidence: p.confidence,
        reason: p.reason,
        predictionTime: p.predictionTime,
        baseMetrics: p.baseMetrics
      }))
    })
  } catch (error) {
    console.error('Error fetching predictions:', error)
    return NextResponse.json(
      { error: 'Failed to fetch predictions' },
      { status: 500 }
    )
  }
}
