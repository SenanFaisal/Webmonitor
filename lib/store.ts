// In-memory store for sites (will be replaced with database in production)
export interface Site {
  id: string
  url: string
  name: string
  status: "up" | "down" | "pending"
  lastChecked: Date | null
  responseTime: number | null
  statusCode: number | null
  createdAt: Date
}

export interface CheckLog {
  id: string
  siteId: string
  status: "up" | "down"
  statusCode: number | null
  responseTime: number | null
  checkedAt: Date
  error?: string
}

// Default demo sites
export const defaultSites: Site[] = [
  {
    id: "1",
    url: "https://example.com",
    name: "Example.com",
    status: "up",
    lastChecked: new Date(),
    responseTime: 245,
    statusCode: 200,
    createdAt: new Date()
  },
  {
    id: "2", 
    url: "https://httpstat.us/500",
    name: "Test Server (Down)",
    status: "down",
    lastChecked: new Date(),
    responseTime: null,
    statusCode: 500,
    createdAt: new Date()
  }
]

export const defaultLogs: CheckLog[] = [
  {
    id: "log-1",
    siteId: "1",
    status: "up",
    statusCode: 200,
    responseTime: 245,
    checkedAt: new Date(Date.now() - 5 * 60 * 1000)
  },
  {
    id: "log-2",
    siteId: "1",
    status: "up",
    statusCode: 200,
    responseTime: 232,
    checkedAt: new Date(Date.now() - 10 * 60 * 1000)
  },
  {
    id: "log-3",
    siteId: "2",
    status: "down",
    statusCode: 500,
    responseTime: null,
    checkedAt: new Date(Date.now() - 5 * 60 * 1000),
    error: "Server returned 500"
  }
]
