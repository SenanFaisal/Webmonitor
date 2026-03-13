import { NextRequest, NextResponse } from "next/server"

interface AlertRequest {
  site: {
    id: string
    name: string
    url: string
  }
  data: {
    status: number
    error?: string
    responseTime?: number
  }
  settings: {
    emailEnabled: boolean
    emailAddress: string
    slackEnabled: boolean
    slackWebhook: string
  }
}

// Send Slack webhook notification
async function sendSlackAlert(webhookUrl: string, site: AlertRequest["site"], data: AlertRequest["data"]) {
  const message = {
    blocks: [
      {
        type: "header",
        text: {
          type: "plain_text",
          text: "🚨 Site Down Alert",
          emoji: true
        }
      },
      {
        type: "section",
        fields: [
          {
            type: "mrkdwn",
            text: `*Site:*\n${site.name}`
          },
          {
            type: "mrkdwn",
            text: `*URL:*\n<${site.url}|${site.url}>`
          },
          {
            type: "mrkdwn",
            text: `*Status Code:*\n${data.status || "N/A"}`
          },
          {
            type: "mrkdwn",
            text: `*Error:*\n${data.error || "Site returned non-200 status"}`
          }
        ]
      },
      {
        type: "context",
        elements: [
          {
            type: "mrkdwn",
            text: `Detected at ${new Date().toISOString()} | UptimeGuard Monitoring`
          }
        ]
      }
    ]
  }

  const response = await fetch(webhookUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(message)
  })

  if (!response.ok) {
    throw new Error(`Slack webhook failed: ${response.statusText}`)
  }

  return true
}

// Email alert using a simple SMTP approach
// In production, you'd use Nodemailer with proper SMTP credentials
async function sendEmailAlert(email: string, site: AlertRequest["site"], data: AlertRequest["data"]) {
  // For demo purposes, we'll log the email that would be sent
  // In production, integrate with Nodemailer or a service like SendGrid/Resend
  
  console.log("=== EMAIL ALERT ===")
  console.log(`To: ${email}`)
  console.log(`Subject: 🚨 Site Down: ${site.name}`)
  console.log(`Body:`)
  console.log(`Your monitored site ${site.name} (${site.url}) is currently down.`)
  console.log(`Status Code: ${data.status || "N/A"}`)
  console.log(`Error: ${data.error || "Site returned non-200 status"}`)
  console.log(`Detected at: ${new Date().toISOString()}`)
  console.log("===================")

  // To implement with Nodemailer, you would:
  // 1. Install nodemailer: pnpm add nodemailer
  // 2. Configure SMTP settings via environment variables
  // 3. Use something like:
  //
  // import nodemailer from "nodemailer"
  // const transporter = nodemailer.createTransport({
  //   host: process.env.SMTP_HOST,
  //   port: parseInt(process.env.SMTP_PORT || "587"),
  //   auth: {
  //     user: process.env.SMTP_USER,
  //     pass: process.env.SMTP_PASS
  //   }
  // })
  //
  // await transporter.sendMail({
  //   from: process.env.SMTP_FROM,
  //   to: email,
  //   subject: `🚨 Site Down: ${site.name}`,
  //   html: `<h1>Site Down Alert</h1>...`
  // })

  return true
}

export async function POST(request: NextRequest) {
  try {
    const { site, data, settings }: AlertRequest = await request.json()

    if (!site || !data || !settings) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      )
    }

    const results = {
      email: { sent: false, error: null as string | null },
      slack: { sent: false, error: null as string | null }
    }

    // Send Slack alert if enabled
    if (settings.slackEnabled && settings.slackWebhook) {
      try {
        await sendSlackAlert(settings.slackWebhook, site, data)
        results.slack.sent = true
      } catch (error) {
        results.slack.error = error instanceof Error ? error.message : "Failed to send Slack alert"
      }
    }

    // Send Email alert if enabled
    if (settings.emailEnabled && settings.emailAddress) {
      try {
        await sendEmailAlert(settings.emailAddress, site, data)
        results.email.sent = true
      } catch (error) {
        results.email.error = error instanceof Error ? error.message : "Failed to send email alert"
      }
    }

    return NextResponse.json({
      success: true,
      results,
      timestamp: new Date().toISOString()
    })
  } catch (error) {
    return NextResponse.json(
      { error: "Invalid request body" },
      { status: 400 }
    )
  }
}
