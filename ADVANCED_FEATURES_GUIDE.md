# SitePulse Monitor - Advanced Features Implementation Guide

## Overview

Your web monitor project now includes enterprise-grade monitoring capabilities:

- ✅ **Smart Incident Timeline** - Multi-check tracking (DNS, SSL, HTTP, Ping)
- ✅ **Screenshot History** - Hourly website snapshots with comparison
- ✅ **AI Downtime Prediction** - Machine learning-based uptime forecasting
- ✅ **User Journey Monitoring** - Automated workflow testing with Playwright
- ✅ **Automated Cron Jobs** - Scheduled health checks and monitoring
- ✅ **Professional Dashboard UI** - Components for all features

## Installation & Setup

### 1. Install Dependencies

```bash
pnpm install
```

This installs all required packages including:
- `playwright` - Screenshot and user journey automation
- `node-cron` - Scheduled task management
- `pixelmatch` - Image comparison utilities

### 2. Environment Configuration

Create a `.env.local` file in your project root:

```bash
# Database (Required)
MONGODB_URI=mongodb://localhost:27017/webmonitor

# Optional Features
GEMINI_API_KEY=your-gemini-api-key-here
SCREENSHOT_ENABLED=true
SCREENSHOT_INTERVAL=3600000

# Notifications (Optional)
SLACK_WEBHOOK_URL=https://hooks.slack.com/services/YOUR/WEBHOOK/URL
```

### 3. Database Setup

Ensure MongoDB is running:

```bash
# Local MongoDB
mongod

# Or use MongoDB Atlas (cloud)
# Update MONGODB_URI in .env.local
```

## Feature Details

### Feature 1: Smart Incident Timeline

**What it does:**
- Tracks multiple check types: DNS, SSL, HTTP, Ping
- Groups related checks into incidents
- Stores detailed logs in MongoDB

**File Structure:**
```
lib/
  db/
    models.ts          # IncidentLog & CheckResult models
    incidents.ts       # Incident management functions
    checks.ts          # Individual check implementations
```

**Usage Example:**

```typescript
import { createIncident } from '@/lib/db/incidents'
import { performDNSCheck, performSSLCheck } from '@/lib/db/checks'

const incident = await createIncident({
  siteId: '123',
  url: 'https://example.com',
  siteName: 'Example Site',
  status: 'down',
  checks: [
    await performDNSCheck('example.com'),
    await performSSLCheck('https://example.com')
  ]
})
```

### Feature 2: Screenshot History with Comparison

**What it does:**
- Captures hourly website screenshots
- Compares images pixel-by-pixel
- Detects UI changes and potential hacks
- Stores files in `public/screenshots/`

**File Structure:**
```
lib/
  screenshot-service.ts    # Playwright integration
  db/
    screenshots.ts         # Database operations
components/
  monitor/
    screenshot-history.tsx # UI component
```

**API Endpoints:**

```bash
# Capture screenshot
POST /api/screenshot
{
  "siteId": "123",
  "url": "https://example.com"
}

# Get latest screenshot
GET /api/screenshot?siteId=123

# Get screenshot history
GET /api/screenshots/history?siteId=123&limit=50

# Get screenshot comparisons
GET /api/screenshots/history?siteId=123&type=comparisons
```

**Usage in Dashboard:**

```tsx
import { ScreenshotHistory } from '@/components/monitor/screenshot-history'

export default function Dashboard() {
  return <ScreenshotHistory siteId="123" limit={10} />
}
```

### Feature 3: AI Downtime Prediction

**What it does:**
- Analyzes historical incident data
- Calculates availability scores and response times
- Uses Google Gemini API for intelligent predictions (optional)
- Falls back to rule-based prediction if API unavailable

**File Structure:**
```
lib/
  prediction-service.ts    # AI & prediction logic
components/
  monitor/
    uptime-prediction.tsx  # UI component
```

**Base Metrics Used:**
- Availability Score (% uptime)
- Average Response Time (ms)
- Incident Frequency (per day)
- Last Incident Date

**API Endpoints:**

```bash
# Get prediction for a site (with AI if enabled)
POST /api/predictions
{
  "siteId": "123",
  "url": "https://example.com",
  "useAI": true
}

# Get predictions for a site
GET /api/predictions?siteId=123&limit=50

# Get latest predictions for all sites
GET /api/predictions?type=latest
```

**Configuration:**

To use AI predictions, set `GEMINI_API_KEY` in `.env.local`:

```env
GEMINI_API_KEY=your-google-gemini-api-key
```

Without API key, system uses rule-based prediction automatically.

### Feature 4: User Journey Monitoring

**What it does:**
- Records automated user workflows (click, fill, navigate, etc.)
- Executes journeys on schedule
- Captures screenshots during execution
- Detects broken workflows and failed steps

**File Structure:**
```
lib/
  screenshot-service.ts        # executeUserJourney function
  db/
    models.ts                  # UserJourney & UserJourneyResult
components/
  monitor/
    user-journey-monitor.tsx   # UI component
```

**API Endpoints:**

```bash
# Create user journey
POST /api/user-journeys
{
  "siteId": "123",
  "url": "https://example.com",
  "name": "Login Test",
  "steps": [
    { "action": "click", "selector": "a#login" },
    { "action": "fill", "selector": "#email", "value": "test@example.com" },
    { "action": "fill", "selector": "#password", "value": "password" },
    { "action": "click", "selector": "button[type=submit]" },
    { "action": "wait", "waitTime": 2000 },
    { "action": "screenshot" },
    { "action": "check", "selector": ".dashboard" }
  ]
}

# Get user journeys for a site
GET /api/user-journeys?siteId=123

# Execute a user journey
POST /api/user-journeys/execute
{
  "journeyId": "journey123"
}

# Get journey results
GET /api/user-journeys/execute?journeyId=journey123&limit=50
```

**Journey Step Actions:**
- `navigate` - Go to URL
- `click` - Click element
- `fill` - Fill input field
- `wait` - Wait for delay (ms)
- `screenshot` - Take screenshot
- `check` - Verify element exists

**Example:**

```typescript
// Example journey: shopping cart checkout
const checkoutJourney = {
  siteId: '123',
  url: 'https://shop.example.com',
  name: 'Shopping Cart Checkout',
  steps: [
    { action: 'navigate', value: 'https://shop.example.com/products' },
    { action: 'click', selector: '.add-to-cart' },
    { action: 'screenshot' },
    { action: 'click', selector: 'a#checkout' },
    { action: 'wait', waitTime: 1000 },
    { action: 'fill', selector: '#email', value: 'customer@example.com' },
    { action: 'screenshot' },
    { action: 'click', selector: 'button#pay-now' },
    { action: 'wait', waitTime: 2000 },
    { action: 'check', selector: '.order-confirmation' }
  ]
}
```

### Feature 5: Automated Cron Jobs

**What it does:**
- Runs health checks every 5 minutes
- Captures screenshots hourly
- Cleans up old screenshots daily
- Generates predictions automatically

**File Structure:**
```
lib/
  cron-service.ts  # Job scheduling
```

**Schedule:**

| Task | Frequency | Time |
|------|-----------|------|
| Health Checks | Every 5 minutes | `*/5 * * * *` |
| Screenshots | Hourly | `0 * * * *` |
| Cleanup | Daily | `0 2 * * *` (2 AM) |

**Initialization:**

Add to your API route or middleware:

```typescript
import { initializeCronJobs } from '@/lib/cron-service'

// On app startup
const sites = await getSites() // Your function to fetch sites
await initializeCronJobs(sites)
```

## Database Schema

### Collections Created

1. **incident_logs** - Incident records
2. **screenshots** - Screenshot metadata and paths
3. **screenshot_comparisons** - Image comparison results
4. **uptime_predictions** - AI predictions
5. **user_journeys** - User journey definitions
6. **user_journey_results** - Journey execution results

## Usage Examples

### Complete Monitor Page

```tsx
// app/monitor/page.tsx
'use client'

import { ScreenshotHistory } from '@/components/monitor/screenshot-history'
import { UptimePrediction } from '@/components/monitor/uptime-prediction'
import { UserJourneyMonitor } from '@/components/monitor/user-journey-monitor'

export default function MonitorPage() {
  const siteId = '123' // From query/context

  return (
    <div className="space-y-6">
      <UptimePrediction siteId={siteId} />
      <ScreenshotHistory siteId={siteId} limit={12} />
      <UserJourneyMonitor siteId={siteId} />
    </div>
  )
}
```

### Custom Prediction API Call

```typescript
// Generate prediction with AI
const response = await fetch('/api/predictions', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    siteId: 'site123',
    url: 'https://example.com',
    useAI: true // Requires OPENAI_API_KEY
  })
})

const { prediction } = await response.json()
console.log(`Predicted status: ${prediction.predictedStatus}`)
console.log(`Confidence: ${prediction.confidence}%`)
```

## Advanced Configuration

### Custom Screenshot Settings

```typescript
// lib/screenshot-service.ts - modify captureScreenshot
const screenshotResult = await captureScreenshot({
  siteId: 'site123',
  url: 'https://example.com',
  width: 1024,      // Mobile width
  height: 768,
  fullPage: true,   // Capture full page
  waitUntil: 'load' // Different wait strategies
})
```

### Storage Options

Currently: **Filesystem (public/screenshots/)**

To use cloud storage (AWS S3):

1. Install: `pnpm add aws-sdk`
2. Modify `lib/db/screenshots.ts` uploadPath logic
3. Update `SCREENSHOT_PATH` env variable

### Email Alerts Integration

```typescript
// To implement email alerts on incidents:
import nodemailer from 'nodemailer'

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: parseInt(process.env.SMTP_PORT || '587'),
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS
  }
})
```

## Performance Optimization

### Screenshot Cleanup Policy

Modify retention in `lib/cron-service.ts`:

```typescript
// Keep last 7 days instead of 30
await deleteOldScreenshots(undefined, 7)
```

### Database Indexing

Indexes already added for:
- `siteId` + `timestamp`
- `status` + `timestamp`
- Fast queries by site

### Cron Job Optimization

Disable features you don't use:

```typescript
// In cron-service.ts initializeCronJobs()
// Remove jobs you don't need
// activeJobs.set('screenshot', screenshotJob) // Remove if not needed
```

## Troubleshooting

### Screenshots Not Capturing

```
Error: Playwright not installed
```
Solution: `pnpm add playwright`

### AI Predictions Failing

```
Error: GEMINI_API_KEY not set
```
Solution: System falls back to rule-based prediction automatically

### MongoDB Connection Error

```
Error: MONGODB_URI is not defined
```
Solution: Ensure `.env.local` has correct `MONGODB_URI`

### Screenshots Directory Issues

```bash
# Ensure public/screenshots exists
mkdir -p public/screenshots
chmod 755 public/screenshots
```

## Next Steps

1. **Test Environment**: Run locally with test data
2. **Production Deployment**: Consider cloud storage for screenshots
3. **Custom Journeys**: Define user workflows for your sites
4. **Alerting**: Integrate with Slack/Email notifications
5. **Analytics**: Track trends in predictions and screenshots

## API Summary

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/screenshot` | POST/GET | Capture/fetch screenshot |
| `/api/screenshots/history` | GET | History & comparisons |
| `/api/predictions` | POST/GET | Generate/fetch predictions |
| `/api/user-journeys` | POST/GET | Create/fetch journeys |
| `/api/user-journeys/execute` | POST/GET | Execute/fetch results |

## Support

For detailed information on specific features, see:
- [Playwright Documentation](https://playwright.dev)
- [MongoDB Guide](https://docs.mongodb.com)
- [Google Gemini API Reference](https://ai.google.dev)
