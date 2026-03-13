import { UptimePredictionModel, UptimePrediction } from './db/models'
import { connectDB } from './db/connection'
import { getIncidentsForSite } from './db/incidents'
import { getScreenshotHistory } from './db/screenshots'

export interface PredictionInput {
  siteId: string
  url: string
  useAI?: boolean
}

/**
 * Calculate base metrics for prediction
 */
async function calculateBaseMetrics(siteId: string) {
  const incidents = await getIncidentsForSite(siteId, 100)
  
  if (incidents.length === 0) {
    return {
      availabilityScore: 100,
      avgResponseTime: 200,
      incidentFrequency: 0,
      lastIncident: undefined
    }
  }

  // Calculate availability score (percentage of up incidents)
  const upIncidents = incidents.filter(i => i.status === 'up').length
  const availabilityScore = (upIncidents / incidents.length) * 100

  // Calculate average response time
  const responseTimes = incidents
    .flatMap(i => i.checks)
    .filter(c => c.responseTime)
    .map(c => c.responseTime!)

  const avgResponseTime =
    responseTimes.length > 0
      ? responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length
      : 200

  // Calculate incident frequency (incidents per day)
  const thirtyDaysAgo = new Date()
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

  const recentIncidents = incidents.filter(
    i => new Date(i.startTime) > thirtyDaysAgo
  )
  
  const incidentFrequency = (recentIncidents.length / 30) * 100

  const lastIncident = incidents.length > 0 ? new Date(incidents[0].startTime) : undefined

  return {
    availabilityScore,
    avgResponseTime,
    incidentFrequency,
    lastIncident
  }
}

/**
 * Simple rule-based prediction (local)
 */
function ruleBasedPrediction(metrics: {
  availabilityScore: number
  avgResponseTime: number
  incidentFrequency: number
  lastIncident?: Date
}) {
  let predictedStatus: 'up' | 'down' | 'degraded' = 'up'
  let confidence = 85
  let reason = 'Site is operating normally'

  // More aggressive incident rate
  if (metrics.incidentFrequency > 5) {
    predictedStatus = 'down'
    confidence = 90
    reason = 'High incident frequency detected'
  }
  // Recent incident within 1 hour
  else if (metrics.lastIncident) {
    const hoursSinceIncident =
      (Date.now() - new Date(metrics.lastIncident).getTime()) / (1000 * 60 * 60)
    if (hoursSinceIncident < 1) {
      predictedStatus = 'down'
      confidence = 95
      reason = 'Recent incident detected'
    } else if (hoursSinceIncident < 4) {
      predictedStatus = 'degraded'
      confidence = 80
      reason = 'Incident occurred recently'
    }
  }
  // Low availability
  if (metrics.availabilityScore < 70) {
    predictedStatus = 'degraded'
    confidence = 85
    reason = 'Low availability score'
  }
  // High response time
  else if (metrics.avgResponseTime > 5000) {
    predictedStatus = 'degraded'
    confidence = 75
    reason = 'High response times detected'
  }

  return {
    predictedStatus,
    confidence,
    reason
  }
}

/**
 * Get prediction from Google Gemini
 */
async function getAIPrediction(
  metrics: {
    availabilityScore: number
    avgResponseTime: number
    incidentFrequency: number
    lastIncident?: Date
  },
  url: string
) {
  const geminiApiKey = process.env.GEMINI_API_KEY
  
  if (!geminiApiKey) {
    console.warn('GEMINI_API_KEY not set, falling back to rule-based prediction')
    return ruleBasedPrediction(metrics)
  }

  try {
    // Using fetch to call Google Gemini API
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${geminiApiKey}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: `You are an expert website uptime prediction system. Analyze the provided metrics and predict the likelihood of downtime in the next 24 hours.

Analyze these website metrics and predict uptime status:
            
URL: ${url}
Availability Score: ${metrics.availabilityScore}%
Average Response Time: ${metrics.avgResponseTime}ms
Incident Frequency (per day): ${metrics.incidentFrequency}
Last Incident: ${metrics.lastIncident ? metrics.lastIncident.toISOString() : 'None'}

Respond ONLY in JSON format with no additional text:
{
  "predictedStatus": "up" | "down" | "degraded",
  "confidence": 0-100,
  "reason": "brief explanation"
}`
                }
              ]
            }
          ],
          generationConfig: {
            temperature: 0.3,
            maxOutputTokens: 150
          }
        })
      }
    )

    const data = await response.json()
    
    if (data.error) {
      console.error('Gemini API error:', data.error)
      return ruleBasedPrediction(metrics)
    }

    const content = data.candidates?.[0]?.content?.parts?.[0]?.text
    if (!content) {
      console.error('No content in Gemini response')
      return ruleBasedPrediction(metrics)
    }

    // Extract JSON from response (in case there's extra text)
    const jsonMatch = content.match(/\{[^}]+\}/)
    const jsonString = jsonMatch ? jsonMatch[0] : content
    const parsed = JSON.parse(jsonString)

    return {
      predictedStatus: parsed.predictedStatus || 'up',
      confidence: parsed.confidence || 70,
      reason: parsed.reason || 'AI analysis completed'
    }
  } catch (error) {
    console.error('Error calling Gemini API:', error)
    return ruleBasedPrediction(metrics)
  }
}

/**
 * Generate uptime prediction for a site
 */
export async function generateUptimePrediction(
  input: PredictionInput
): Promise<UptimePrediction> {
  await connectDB()

  const metrics = await calculateBaseMetrics(input.siteId)

  const prediction = input.useAI
    ? await getAIPrediction(metrics, input.url)
    : ruleBasedPrediction(metrics)

  const predictionRecord = new UptimePredictionModel({
    siteId: input.siteId,
    url: input.url,
    predictionTime: new Date(),
    predictedStatus: prediction.predictedStatus,
    confidence: prediction.confidence,
    reason: prediction.reason,
    baseMetrics: metrics
  })

  return await predictionRecord.save()
}

/**
 * Get latest predictions for all sites
 */
export async function getLatestPredictions(): Promise<UptimePrediction[]> {
  await connectDB()

  // Get latest prediction for each site
  const predictions = await UptimePredictionModel.aggregate([
    {
      $sort: { siteId: 1, predictionTime: -1 }
    },
    {
      $group: {
        _id: '$siteId',
        latestPrediction: { $first: '$$ROOT' }
      }
    },
    {
      $replaceRoot: { newRoot: '$latestPrediction' }
    }
  ])

  return predictions
}

/**
 * Get predictions for a specific site
 */
export async function getPredictionsForSite(
  siteId: string,
  limit: number = 50
): Promise<UptimePrediction[]> {
  await connectDB()

  return await UptimePredictionModel.find({ siteId })
    .sort({ predictionTime: -1 })
    .limit(limit)
    .exec()
}
