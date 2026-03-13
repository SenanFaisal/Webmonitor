import { Globe, Clock, Mail, MessageSquare, Server, BarChart3 } from "lucide-react"

const features = [
  {
    icon: Globe,
    title: "HTTP Status Monitoring",
    description: "Check if status code equals 200. If not, we alert you immediately."
  },
  {
    icon: Clock,
    title: "5-Minute Intervals",
    description: "Scheduled checks every 5 minutes using reliable cron jobs."
  },
  {
    icon: Mail,
    title: "Email Alerts",
    description: "Instant email notifications via Nodemailer when sites go down."
  },
  {
    icon: MessageSquare,
    title: "Slack Integration",
    description: "Send alerts to your Slack channels via webhooks."
  },
  {
    icon: Server,
    title: "Node.js Backend",
    description: "Built with Express for fast, reliable performance."
  },
  {
    icon: BarChart3,
    title: "Response Time Tracking",
    description: "Monitor response times and track performance over time."
  }
]

export function Features() {
  return (
    <section id="features" className="border-t border-border py-24">
      <div className="mx-auto max-w-6xl px-6">
        <div className="text-center">
          <span className="text-sm font-medium text-primary">Features</span>
          <h2 className="mt-3 text-balance text-3xl font-bold tracking-tight md:text-4xl">
            Everything you need to monitor uptime
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-muted-foreground">
            A complete toolkit for website monitoring, built with the technologies that matter for your portfolio.
          </p>
        </div>

        <div className="mt-16 grid gap-8 md:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => (
            <div
              key={feature.title}
              className="flex gap-4 rounded-xl border border-border bg-card/50 p-6"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-secondary">
                <feature.icon className="h-5 w-5 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold">{feature.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{feature.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
