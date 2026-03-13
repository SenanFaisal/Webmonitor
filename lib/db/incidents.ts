import { IncidentLogModel, IncidentLog, CheckResult } from './models'
import { connectDB } from './connection'

interface IncidentCreateInput {
  siteId: string
  url: string
  siteName: string
  status: 'up' | 'down'
  checks: Omit<CheckResult, 'timestamp'>[]
  severity?: 'critical' | 'warning' | 'info'
  summary?: string
}

// Create a new incident log
export async function createIncident(input: IncidentCreateInput): Promise<IncidentLog> {
  await connectDB()
  
  const severity = input.severity || (input.status === 'down' ? 'critical' : 'warning')
  const summary = input.summary || `${input.siteName} is ${input.status}`
  
  const incident = new IncidentLogModel({
    siteId: input.siteId,
    url: input.url,
    siteName: input.siteName,
    status: input.status,
    severity,
    checks: input.checks.map(check => ({
      ...check,
      timestamp: new Date()
    })),
    summary,
    startTime: new Date(),
    alertSent: false
  })

  return await incident.save()
}

// Get incidents for a site
export async function getIncidentsForSite(
  siteId: string, 
  limit: number = 50, 
  skip: number = 0
): Promise<IncidentLog[]> {
  await connectDB()
  
  return await IncidentLogModel.find({ siteId })
    .sort({ startTime: -1 })
    .limit(limit)
    .skip(skip)
    .exec()
}

// Get all incidents (for dashboard)
export async function getAllIncidents(
  limit: number = 100,
  skip: number = 0
): Promise<IncidentLog[]> {
  await connectDB()
  
  return await IncidentLogModel.find({})
    .sort({ startTime: -1 })
    .limit(limit)
    .skip(skip)
    .exec()
}

// Get active incidents (not resolved)
export async function getActiveIncidents(): Promise<IncidentLog[]> {
  await connectDB()
  
  return await IncidentLogModel.find({ 
    endTime: { $exists: false, $eq: null }
  })
    .sort({ startTime: -1 })
    .exec()
}

// Resolve an incident
export async function resolveIncident(
  incidentId: string,
  resolution?: string
): Promise<IncidentLog | null> {
  await connectDB()
  
  return await IncidentLogModel.findByIdAndUpdate(
    incidentId,
    {
      endTime: new Date(),
      resolution: resolution || 'Issue resolved'
    },
    { new: true }
  )
}

// Get timeline statistics
export async function getIncidentStats(siteId?: string): Promise<{
  totalIncidents: number
  activeIncidents: number
  resolvedIncidents: number
  criticalCount: number
  averageDowntime: number
}> {
  await connectDB()
  
  const query = siteId ? { siteId } : {}
  
  const totalIncidents = await IncidentLogModel.countDocuments(query)
  const activeIncidents = await IncidentLogModel.countDocuments({ ...query, endTime: null })
  const resolvedIncidents = await IncidentLogModel.countDocuments({ ...query, endTime: { $ne: null } })
  const criticalCount = await IncidentLogModel.countDocuments({ ...query, severity: 'critical' })
  
  // Calculate average downtime
  const incidents = await IncidentLogModel.find(query).select('startTime endTime').exec()
  let totalDowntime = 0
  incidents.forEach((incident: any) => {
    if (incident.endTime) {
      totalDowntime += (incident.endTime.getTime() - incident.startTime.getTime())
    }
  })
  const averageDowntime = incidents.length > 0 ? totalDowntime / incidents.length / 1000 / 60 : 0
  
  return {
    totalIncidents,
    activeIncidents,
    resolvedIncidents,
    criticalCount,
    averageDowntime: Math.round(averageDowntime)
  }
}

// Check if there's an active incident and update or create
export async function logCheckResult(
  siteId: string,
  url: string,
  siteName: string,
  checks: Omit<CheckResult, 'timestamp'>[]
): Promise<{ modified: boolean; incident?: IncidentLog }> {
  await connectDB()
  
  const hasFailed = checks.some(check => check.status === 'down')
  const status = hasFailed ? 'down' : 'up'
  
  // Check for active incident
  const activeIncident = await IncidentLogModel.findOne({
    siteId,
    endTime: null
  })
  
  if (status === 'down') {
    if (activeIncident) {
      // Update existing incident with new checks
      activeIncident.checks.push(...checks.map(check => ({
        ...check,
        timestamp: new Date()
      })))
      await activeIncident.save()
      return { modified: true, incident: activeIncident }
    } else {
      // Create new incident
      const incident = await createIncident({
        siteId,
        url,
        siteName,
        status: 'down',
        checks,
        severity: 'critical',
        summary: `${siteName} went down - Multiple checks failed`
      })
      return { modified: true, incident }
    }
  } else {
    if (activeIncident) {
      // Resolve incident
      const resolved = await resolveIncident(activeIncident._id.toString())
      return { modified: true, incident: resolved || undefined }
    }
    return { modified: false }
  }
}
