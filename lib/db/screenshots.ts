import { ScreenshotModel, Screenshot, ScreenshotComparisonModel, ScreenshotComparison } from './models'
import { connectDB } from './connection'
import * as crypto from 'crypto'
import * as fs from 'fs/promises'
import * as path from 'path'

// Create screenshots directory if it doesn't exist
const SCREENSHOTS_DIR = path.join(process.cwd(), 'public', 'screenshots')

export async function ensureScreenshotsDir() {
  try {
    await fs.mkdir(SCREENSHOTS_DIR, { recursive: true })
  } catch (error) {
    console.error('Error creating screenshots directory:', error)
  }
}

// Calculate hash of image file for comparison
export async function calculateImageHash(filePath: string): Promise<string> {
  try {
    const fileContent = await fs.readFile(filePath)
    return crypto.createHash('sha256').update(fileContent).digest('hex')
  } catch (error) {
    console.error('Error calculating image hash:', error)
    throw error
  }
}

// Save screenshot to database
export async function saveScreenshot(input: {
  siteId: string
  url: string
  filePath: string
  width: number
  height: number
  metadata?: Record<string, any>
}): Promise<Screenshot> {
  await connectDB()
  ensureScreenshotsDir()

  const hash = await calculateImageHash(input.filePath)
  const fileStats = await fs.stat(input.filePath)

  const screenshot = new ScreenshotModel({
    siteId: input.siteId,
    url: input.url,
    filePath: input.filePath,
    fileSize: fileStats.size,
    hash,
    capturedAt: new Date(),
    width: input.width,
    height: input.height,
    metadata: input.metadata
  })

  return await screenshot.save()
}

// Get latest screenshot for a site
export async function getLatestScreenshot(siteId: string): Promise<Screenshot | null> {
  await connectDB()
  
  return await ScreenshotModel.findOne({ siteId })
    .sort({ capturedAt: -1 })
    .exec()
}

// Get screenshot history
export async function getScreenshotHistory(
  siteId: string,
  limit: number = 50,
  skip: number = 0
): Promise<Screenshot[]> {
  await connectDB()
  
  return await ScreenshotModel.find({ siteId })
    .sort({ capturedAt: -1 })
    .limit(limit)
    .skip(skip)
    .exec()
}

// Get screenshot by ID
export async function getScreenshot(screenshotId: string): Promise<Screenshot | null> {
  await connectDB()
  
  return await ScreenshotModel.findById(screenshotId).exec()
}

// ==================== COMPARISON LOGIC ====================

// Simple pixel-based comparison (using image processing)
// For production, consider using libraries like 'pixelmatch' or 'resemblejs'
export async function compareScreenshots(
  beforePath: string,
  afterPath: string
): Promise<{
  differencePercentage: number
  hasSignificantChanges: boolean
}> {
  try {
    // For now, use a simple file size and hash comparison
    // In production, you'd use image comparison libraries
    const beforeStats = await fs.stat(beforePath)
    const afterStats = await fs.stat(afterPath)

    const beforeHash = await calculateImageHash(beforePath)
    const afterHash = await calculateImageHash(afterPath)

    if (beforeHash === afterHash) {
      return {
        differencePercentage: 0,
        hasSignificantChanges: false
      }
    }

    // Rough estimate based on file size difference
    const sizeDifference = Math.abs(beforeStats.size - afterStats.size)
    const maxSize = Math.max(beforeStats.size, afterStats.size)
    const differencePercentage = (sizeDifference / maxSize) * 100

    return {
      differencePercentage: Math.min(differencePercentage, 100),
      hasSignificantChanges: differencePercentage > 10 // 10% threshold
    }
  } catch (error) {
    console.error('Error comparing screenshots:', error)
    return {
      differencePercentage: 0,
      hasSignificantChanges: false
    }
  }
}

// Save screenshot comparison to database
export async function saveScreenshotComparison(input: {
  siteId: string
  beforeScreenshotId: string
  afterScreenshotId: string
}): Promise<ScreenshotComparison> {
  await connectDB()

  const beforeScreenshot = await ScreenshotModel.findById(input.beforeScreenshotId)
  const afterScreenshot = await ScreenshotModel.findById(input.afterScreenshotId)

  if (!beforeScreenshot || !afterScreenshot) {
    throw new Error('One or both screenshots not found')
  }

  const comparison = await compareScreenshots(
    beforeScreenshot.filePath,
    afterScreenshot.filePath
  )

  // Determine change type with simple heuristics
  let changeType: 'ui-change' | 'anomaly' | 'normal' | 'possible-hack' = 'normal'
  
  if (comparison.differencePercentage > 50) {
    changeType = 'possible-hack' // Major layout change
  } else if (comparison.differencePercentage > 20) {
    changeType = 'ui-change' // Moderate change
  } else if (comparison.differencePercentage > 5) {
    changeType = 'anomaly' // Minor change
  }

  const comparisonRecord = new ScreenshotComparisonModel({
    siteId: input.siteId,
    beforeScreenshotId: input.beforeScreenshotId,
    afterScreenshotId: input.afterScreenshotId,
    differencePercentage: comparison.differencePercentage,
    hasSignificantChanges: comparison.hasSignificantChanges,
    changeType,
    description: `${comparison.differencePercentage.toFixed(2)}% change detected`
  })

  return await comparisonRecord.save()
}

// Get comparisons for a site
export async function getScreenshotComparisons(
  siteId: string,
  limit: number = 50,
  skip: number = 0
): Promise<ScreenshotComparison[]> {
  await connectDB()
  
  return await ScreenshotComparisonModel.find({ siteId })
    .sort({ createdAt: -1 })
    .limit(limit)
    .skip(skip)
    .populate('beforeScreenshotId')
    .populate('afterScreenshotId')
    .exec()
}

// Delete old screenshots (keep last 30 days)
export async function deleteOldScreenshots(siteId?: string, daysToKeep: number = 30) {
  await connectDB()

  const cutoffDate = new Date()
  cutoffDate.setDate(cutoffDate.getDate() - daysToKeep)

  const query = siteId ? { siteId, capturedAt: { $lt: cutoffDate } } : { capturedAt: { $lt: cutoffDate } }

  try {
    const screenshotsToDelete = await ScreenshotModel.find(query)
    
    for (const screenshot of screenshotsToDelete) {
      try {
        await fs.unlink(screenshot.filePath)
      } catch (error) {
        console.warn(`Could not delete file: ${screenshot.filePath}`)
      }
    }

    const result = await ScreenshotModel.deleteMany(query)
    return result
  } catch (error) {
    console.error('Error deleting old screenshots:', error)
    throw error
  }
}
