import * as path from 'path'
import * as fs from 'fs/promises'

// Playwright will be imported dynamically to avoid issues if not installed
let playwright: any

async function initPlaywright() {
  if (!playwright) {
    try {
      playwright = await import('playwright')
    } catch (error) {
      console.error('Playwright not installed. Install with: pnpm add playwright')
      throw error
    }
  }
  return playwright
}

export interface ScreenshotCaptureOptions {
  siteId: string
  url: string
  width?: number
  height?: number
  fullPage?: boolean
  waitUntil?: 'load' | 'domcontentloaded' | 'networkidle'
}

export interface ScreenshotResult {
  filePath: string
  width: number
  height: number
  url: string
  timestamp: Date
}

// Ensure screenshots directory exists
async function ensureScreenshotDir() {
  const dir = path.join(process.cwd(), 'public', 'screenshots')
  await fs.mkdir(dir, { recursive: true })
  return dir
}

/**
 * Capture a screenshot of a website
 */
export async function captureScreenshot(
  options: ScreenshotCaptureOptions
): Promise<ScreenshotResult> {
  const pw = await initPlaywright()
  const browser = await pw.chromium.launch()
  
  try {
    const context = await browser.newContext({
      viewport: {
        width: options.width || 1920,
        height: options.height || 1080
      }
    })

    const page = await context.newPage()

    // Set timeout
    page.setDefaultTimeout(30000)
    page.setDefaultNavigationTimeout(30000)

    // Navigate to URL
    await page.goto(options.url, {
      waitUntil: options.waitUntil || 'networkidle'
    })

    // Generate filename
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-')
    const screenshotDir = await ensureScreenshotDir()
    const filename = `${options.siteId}_${timestamp}.png`
    const filePath = path.join(screenshotDir, filename)

    // Take screenshot
    await page.screenshot({
      path: filePath,
      fullPage: options.fullPage || false
    })

    // Get viewport size
    const viewportSize = page.viewportSize()

    await context.close()

    return {
      filePath,
      width: viewportSize?.width || options.width || 1920,
      height: viewportSize?.height || options.height || 1080,
      url: options.url,
      timestamp: new Date()
    }
  } finally {
    await browser.close()
  }
}

/**
 * Capture before/after comparison screenshots
 */
export async function captureComparisonScreenshots(
  baseUrl: string,
  siteId: string,
  action: () => Promise<void>
): Promise<{ before: ScreenshotResult; after: ScreenshotResult }> {
  const before = await captureScreenshot({
    siteId,
    url: baseUrl,
    fullPage: true
  })

  // Perform action
  await action()

  // Wait for potential changes
  await new Promise(resolve => setTimeout(resolve, 2000))

  const after = await captureScreenshot({
    siteId,
    url: baseUrl,
    fullPage: true
  })

  return { before, after }
}

/**
 * Execute user journey and capture screenshots
 */
export async function executeUserJourney(
  siteId: string,
  url: string,
  steps: Array<{
    action: string
    selector?: string
    value?: string
    waitTime?: number
    expectedResult?: string
  }>
): Promise<{
  success: boolean
  screenshots: string[]
  responseTime: number
  failedStep?: number
  failureReason?: string
}> {
  const pw = await initPlaywright()
  const browser = await pw.chromium.launch()
  const startTime = Date.now()

  try {
    const context = await browser.newContext({
      viewport: { width: 1920, height: 1080 }
    })

    const page = await context.newPage()
    page.setDefaultTimeout(30000)

    const screenshots: string[] = []
    const screenshotDir = await ensureScreenshotDir()

    await page.goto(url, { waitUntil: 'networkidle' })

    for (let i = 0; i < steps.length; i++) {
      const step = steps[i]

      try {
        switch (step.action) {
          case 'click':
            if (step.selector) {
              await page.click(step.selector)
            }
            break

          case 'fill':
            if (step.selector && step.value) {
              await page.fill(step.selector, step.value)
            }
            break

          case 'wait':
            if (step.waitTime) {
              await page.waitForTimeout(step.waitTime)
            }
            break

          case 'screenshot':
            const timestamp = new Date().toISOString().replace(/[:.]/g, '-')
            const screenshotPath = path.join(
              screenshotDir,
              `${siteId}_journey_${i}_${timestamp}.png`
            )
            await page.screenshot({ path: screenshotPath, fullPage: false })
            screenshots.push(`/screenshots/${path.basename(screenshotPath)}`)
            break

          case 'check':
            if (step.expectedResult && step.selector) {
              const element = await page.$(step.selector)
              if (!element) {
                throw new Error(`Expected element not found: ${step.selector}`)
              }
            }
            break
        }

        // Wait after action if specified
        if (step.waitTime) {
          await page.waitForTimeout(step.waitTime)
        }
      } catch (error) {
        const responseTime = Date.now() - startTime
        await context.close()
        return {
          success: false,
          screenshots,
          responseTime,
          failedStep: i,
          failureReason: error instanceof Error ? error.message : 'Unknown error'
        }
      }
    }

    const responseTime = Date.now() - startTime
    await context.close()

    return {
      success: true,
      screenshots,
      responseTime
    }
  } finally {
    await browser.close()
  }
}
