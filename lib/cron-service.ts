import cron from 'node-cron'
import { connectDB } from './db/connection'
import { captureScreenshot } from './screenshot-service'
import { saveScreenshot, getLatestScreenshot, saveScreenshotComparison, deleteOldScreenshots } from './db/screenshots'
import { generateUptimePrediction } from './prediction-service'
import { performDNSCheck, performSSLCheck } from './db/checks'
import { createIncident } from './db/incidents'

// Store for active jobs
const activeJobs: Map<string, any> = new Map()

interface Site {
  _id: string
  name: string
  url: string
}

/**
 * Run comprehensive health check for a site
 */
async function runSiteHealthCheck(site: Site) {
  try {
    await connectDB()

    const hostname = new URL(site.url).hostname
    const checks = []

    // DNS Check
    try {
      const dnsCheck = await performDNSCheck(hostname)
      checks.push(dnsCheck)
    } catch (error) {
      console.error(`DNS check failed for ${site.name}:`, error)
    }

    // SSL Check
    try {
      const sslCheck = await performSSLCheck(site.url)
      checks.push(sslCheck)
    } catch (error) {
      console.error(`SSL check failed for ${site.name}:`, error)
    }

    // HTTP Check (via fetch)
    try {
      const httpCheckResult = await fetch(site.url, {
        method: 'HEAD',
        timeout: 10000
      })

      const responseTime = Date.now()
      checks.push({
        type: 'http',
        status: httpCheckResult.ok ? 'up' : 'down',
        statusCode: httpCheckResult.status,
        responseTime: responseTime,
        timestamp: new Date()
      })
    } catch (error) {
      console.error(`HTTP check failed for ${site.name}:`, error)
    }

    // If any critical check failed, create incident
    const hasFailures = checks.some(c => c.status === 'down')
    
    if (hasFailures) {
      await createIncident({
        siteId: site._id.toString(),
        url: site.url,
        siteName: site.name,
        status: 'down',
        checks,
        severity: 'critical',
        summary: `${site.name} health check failed`
      })
    }

    // Generate prediction
    await generateUptimePrediction({
      siteId: site._id.toString(),
      url: site.url,
      useAI: false // Set to true if you want AI predictions
    })

    return { site: site.name, checks: checks.length, hasFailures }
  } catch (error) {
    console.error(`Error running health check for ${site.name}:`, error)
    return { site: site.name, error: error instanceof Error ? error.message : 'Unknown error' }
  }
}

/**
 * Capture and compare screenshots
 */
async function captureAndCompareScreenshot(site: Site) {
  try {
    await connectDB()

    // Get latest screenshot
    const latestScreenshot = await getLatestScreenshot(site._id.toString())

    // Capture new screenshot
    const screenshotResult = await captureScreenshot({
      siteId: site._id.toString(),
      url: site.url,
      fullPage: false,
      waitUntil: 'networkidle'
    })

    const savedScreenshot = await saveScreenshot({
      siteId: site._id.toString(),
      url: site.url,
      filePath: screenshotResult.filePath,
      width: screenshotResult.width,
      height: screenshotResult.height,
      metadata: { capturedAt: screenshotResult.timestamp }
    })

    // Compare with previous screenshot
    if (latestScreenshot) {
      await saveScreenshotComparison({
        siteId: site._id.toString(),
        beforeScreenshotId: latestScreenshot._id.toString(),
        afterScreenshotId: savedScreenshot._id.toString()
      })
    }

    return { site: site.name, success: true }
  } catch (error) {
    console.error(`Error capturing screenshot for ${site.name}:`, error)
    return { site: site.name, error: error instanceof Error ? error.message : 'Unknown error' }
  }
}

/**
 * Clean up old screenshots
 */
async function cleanupOldScreenshots() {
  try {
    await connectDB()
    await deleteOldScreenshots(undefined, 30) // Keep 30 days
    console.log('Cleaned up old screenshots')
  } catch (error) {
    console.error('Error cleaning up screenshots:', error)
  }
}

/**
 * Initialize cron jobs
 */
export async function initializeCronJobs(sites: Site[]) {
  try {
    await connectDB()

    // Health check every 5 minutes
    const healthCheckJob = cron.schedule('*/5 * * * *', async () => {
      console.log('[CRON] Running health checks...')
      const results = await Promise.all(sites.map(site => runSiteHealthCheck(site)))
      console.log('[CRON] Health checks completed:', results)
    })

    activeJobs.set('health-check', healthCheckJob)
    console.log('✓ Health check job scheduled (every 5 minutes)')

    // Screenshot capture hourly
    const screenshotJob = cron.schedule('0 * * * *', async () => {
      console.log('[CRON] Capturing screenshots...')
      const results = await Promise.all(sites.map(site => captureAndCompareScreenshot(site)))
      console.log('[CRON] Screenshots captured:', results)
    })

    activeJobs.set('screenshot', screenshotJob)
    console.log('✓ Screenshot job scheduled (hourly)')

    // Cleanup old screenshots daily at 2 AM
    const cleanupJob = cron.schedule('0 2 * * *', async () => {
      console.log('[CRON] Cleaning up old screenshots...')
      await cleanupOldScreenshots()
    })

    activeJobs.set('cleanup', cleanupJob)
    console.log('✓ Cleanup job scheduled (daily at 2 AM)')

    return activeJobs
  } catch (error) {
    console.error('Error initializing cron jobs:', error)
  }
}

/**
 * Stop all cron jobs
 */
export function stopCronJobs() {
  activeJobs.forEach((job, name) => {
    job.stop()
    console.log(`✓ Stopped ${name} job`)
  })
  activeJobs.clear()
}

/**
 * Get cron job status
 */
export function getCronJobStatus() {
  return {
    activeJobs: Array.from(activeJobs.keys()),
    jobCount: activeJobs.size
  }
}
