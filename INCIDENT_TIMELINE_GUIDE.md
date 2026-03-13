# Smart Incident Timeline Feature

The Smart Incident Timeline is a professional-grade monitoring feature for Web Monitor that tracks multiple types of checks and maintains a detailed history of all incidents.

## Features

### 1. **Multi-Check Monitoring**
The system performs comprehensive checks on each monitored site:

- **HTTP Status Check**: Verifies the HTTP status code and response headers
- **DNS Resolution Check**: Verifies the domain resolves to valid IP addresses
- **SSL Certificate Check**: Validates SSL certificates and checks expiration dates
- **Ping Check**: Tests basic connectivity to the server

### 2. **Incident Logging**
Every check result is persisted to MongoDB with detailed information:
- Check type and status
- Response times and error messages
- Detailed check metadata (SSL cert info, DNS records, HTTP headers, etc.)
- Timestamp of each check

### 3. **Timeline Visualization**
View a chronological timeline of all incidents for each site:
- Active vs resolved incidents
- Incident severity levels (Critical, Warning, Info)
- Downtime duration calculations
- Check results breakdown per incident

### 4. **Statistics & Analytics**
Dashboard displays:
- Total incidents count
- Active incidents
- Resolved incidents
- Critical incidents
- Average downtime duration

## Architecture

### Database Layer (`lib/db/`)

#### `connection.ts`
- MongoDB connection management with connection pooling
- Global cache to prevent multiple connections

#### `models.ts`
- **CheckResult**: Individual check results (HTTP, DNS, SSL, Ping)
- **IncidentLog**: Groups multiple checks into a single incident
- MongoDB schemas with proper indexing for performance

#### `checks.ts`
- `performDNSCheck()`: DNS resolution validation
- `performSSLCheck()`: SSL certificate validation
- `performHTTPCheck()`: HTTP status check
- `performPingCheck()`: Basic connectivity check
- `runAllChecks()`: Executes all checks in parallel

#### `incidents.ts`
- `createIncident()`: Create new incident records
- `getIncidentsForSite()`: Fetch incidents for a specific site
- `logCheckResult()`: Log check results and manage incident state
- `getIncidentStats()`: Calculate statistics
- `resolveIncident()`: Mark incidents as resolved

### API Routes

#### `/api/check-advanced` (POST)
Performs all checks and logs results to database.

**Request:**
```json
{
  "url": "https://example.com",
  "siteId": "site-123",
  "siteName": "Example Site"
}
```

**Response:**
```json
{
  "siteId": "site-123",
  "url": "https://example.com",
  "status": "up",
  "checks": [
    {
      "type": "http",
      "status": "up",
      "responseTime": 245,
      "details": { ... }
    },
    {
      "type": "dns",
      "status": "up",
      "responseTime": 123,
      "details": { ... }
    },
    {
      "type": "ssl",
      "status": "up",
      "details": { ... }
    },
    {
      "type": "ping",
      "status": "up",
      "responseTime": 89,
      "details": { ... }
    }
  ],
  "incident": { ... },
  "checkedAt": "2026-03-08T10:30:00Z"
}
```

#### `/api/incidents/sites?siteId=...` (GET)
Fetch incidents for a specific site.

**Query Parameters:**
- `siteId`: Site ID
- `limit`: Max results (default: 50)
- `skip`: Pagination offset (default: 0)

**Response:**
```json
{
  "incidents": [...],
  "stats": {
    "totalIncidents": 15,
    "activeIncidents": 2,
    "resolvedIncidents": 13,
    "criticalCount": 5,
    "averageDowntime": 1250
  },
  "pagination": { ... }
}
```

#### `/api/incidents` (GET)
Fetch all incidents across all sites.

**Query Parameters:**
- `filter`: "all", "active", or "resolved" (default: "all")
- `limit`: Max results (default: 100)
- `skip`: Pagination offset (default: 0)

### Frontend Components

#### `IncidentTimeline`
Main component that fetches and displays incidents for a site.
- Auto-refreshes every 30 seconds
- Shows statistics
- Handles loading and error states

#### `IncidentTimelineItem`
Individual incident display with:
- Status indicator (up/down/warning)
- Severity badge
- Timeline information
- Check results breakdown
- Resolution details

#### `CheckDetailsDialog`
Modal showing detailed information about individual checks with:
- Check descriptions
- Performance metrics
- Error details
- Certificate information
- DNS records

## Setup & Configuration

### 1. Install Dependencies
```bash
npm install
# or
pnpm install
```

### 2. Configure MongoDB
Create a `.env.local` file in the project root:
```env
MONGODB_URI=mongodb://your-mongodb-connection-string/webmonitor
```

### 3. Local MongoDB (Optional)
For development, you can use MongoDB locally:
```bash
# Install MongoDB (macOS with Homebrew)
brew tap mongodb/brew
brew install mongodb-community

# Start MongoDB
brew services start mongodb-community

# Default local connection
MONGODB_URI=mongodb://localhost:27017/webmonitor
```

### 4. Cloud MongoDB (Recommended for Production)
Use MongoDB Atlas:
```env
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/webmonitor
```

## Usage

### 1. Monitor Sites
Add sites to monitor from the dashboard. Each site will:
- Be checked using the advanced multi-check system
- Have its results stored in MongoDB
- Automatically create incident records on failures

### 2. View Timeline
- Click on a site card to view its Incident Timeline
- Or use the "Incident Timeline" tab in the dashboard
- Select a specific site to view its history

### 3. Analyze Incidents
Each incident shows:
- **When it occurred**: Start and end times
- **How long it lasted**: Downtime duration
- **What failed**: Individual check results
- **Why it failed**: Error messages and details
- **How it was resolved**: Resolution notes (if applicable)

## Data Retention

By default, all incident data is stored indefinitely. To implement data retention policies:

```typescript
// Example: Delete incidents older than 90 days
const ninetyDaysAgo = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000)
await IncidentLogModel.deleteMany({ startTime: { $lt: ninetyDaysAgo } })
```

## Performance Considerations

### Indexing
The database includes optimized indexes:
- `siteId` + `startTime` for efficient timeline queries
- `status` + `startTime` for incident filtering

### Pagination
Use pagination to avoid loading too many records:
```typescript
const incidents = await getIncidentsForSite(siteId, limit: 50, skip: 0)
```

### Connection Pooling
MongoDB connection is pooled globally to prevent connection exhaustion.

## Error Handling

The system gracefully handles:
- Network failures
- Timeouts
- SSL certificate errors
- DNS resolution failures
- Database connection errors

Each error is logged with details for debugging.

## Future Enhancements

Potential improvements:
- Slack/Email alerts for incidents
- Predictive failure detection using ML
- Custom alert rules and thresholds
- Advanced filtering and search
- Export incident data (CSV, PDF)
- SLA tracking and reporting
- Webhook notifications
- Integration with incident management tools

## Troubleshooting

### MongoDB Connection Issues
Check your connection string in `.env.local` and ensure:
- MongoDB is running
- Credentials are correct
- Network access is allowed (for cloud databases)

### No Incidents Appearing
- Verify MongoDB is connected
- Check browser console for errors
- Ensure checks are running (see monitor page)
- Wait 30 seconds for data to sync

### Performance Issues
- Check MongoDB indexes
- Review database size and optimize with data retention policies
- Increase pagination limits if needed

## API Documentation

Full API documentation is available in the individual route files:
- `/app/api/check-advanced/route.ts`
- `/app/api/incidents/route.ts`
- `/app/api/incidents/sites/route.ts`
