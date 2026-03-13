import { NextRequest, NextResponse } from "next/server"

// In-memory store (replace with database in production)
let sites: Array<{
  id: string
  url: string
  name: string
  status: "up" | "down" | "pending"
  lastChecked: string | null
  responseTime: number | null
  statusCode: number | null
  createdAt: string
}> = [
  {
    id: "1",
    url: "https://example.com",
    name: "Example.com",
    status: "up",
    lastChecked: new Date().toISOString(),
    responseTime: 245,
    statusCode: 200,
    createdAt: new Date().toISOString()
  }
]

// GET all sites
export async function GET() {
  return NextResponse.json({ sites })
}

// POST - Add new site
export async function POST(request: NextRequest) {
  try {
    const { url, name } = await request.json()

    if (!url || !name) {
      return NextResponse.json(
        { error: "URL and name are required" },
        { status: 400 }
      )
    }

    // Validate URL
    try {
      new URL(url)
    } catch {
      return NextResponse.json(
        { error: "Invalid URL format" },
        { status: 400 }
      )
    }

    const newSite = {
      id: crypto.randomUUID(),
      url,
      name,
      status: "pending" as const,
      lastChecked: null,
      responseTime: null,
      statusCode: null,
      createdAt: new Date().toISOString()
    }

    sites.push(newSite)

    return NextResponse.json({ site: newSite }, { status: 201 })
  } catch {
    return NextResponse.json(
      { error: "Invalid request body" },
      { status: 400 }
    )
  }
}

// DELETE - Remove site
export async function DELETE(request: NextRequest) {
  try {
    const { id } = await request.json()

    if (!id) {
      return NextResponse.json(
        { error: "Site ID is required" },
        { status: 400 }
      )
    }

    const index = sites.findIndex(s => s.id === id)
    
    if (index === -1) {
      return NextResponse.json(
        { error: "Site not found" },
        { status: 404 }
      )
    }

    sites.splice(index, 1)

    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json(
      { error: "Invalid request body" },
      { status: 400 }
    )
  }
}

// PATCH - Update site status after check
export async function PATCH(request: NextRequest) {
  try {
    const { id, status, statusCode, responseTime } = await request.json()

    if (!id) {
      return NextResponse.json(
        { error: "Site ID is required" },
        { status: 400 }
      )
    }

    const site = sites.find(s => s.id === id)
    
    if (!site) {
      return NextResponse.json(
        { error: "Site not found" },
        { status: 404 }
      )
    }

    site.status = status
    site.statusCode = statusCode
    site.responseTime = responseTime
    site.lastChecked = new Date().toISOString()

    return NextResponse.json({ site })
  } catch {
    return NextResponse.json(
      { error: "Invalid request body" },
      { status: 400 }
    )
  }
}
