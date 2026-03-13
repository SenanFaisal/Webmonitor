import Link from "next/link"
import { ArrowRight, Zap, Shield, Bell } from "lucide-react"
import { Button } from "@/components/ui/button"

export function Hero() {
  return (
    <section className="relative overflow-hidden py-24 md:py-32">
      {/* Background grid pattern */}
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,#1a1a1a_1px,transparent_1px),linear-gradient(to_bottom,#1a1a1a_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_110%)]" />
      
      <div className="relative mx-auto max-w-6xl px-6">
        <div className="flex flex-col items-center text-center">
          {/* Badge */}
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-border bg-secondary px-4 py-1.5 text-sm">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
            </span>
            <span className="text-muted-foreground">Real-time monitoring for modern teams</span>
          </div>

          {/* Headline */}
          <h1 className="max-w-4xl text-balance text-4xl font-bold tracking-tight md:text-6xl lg:text-7xl">
            Never miss a{" "}
            <span className="text-primary">downtime</span>
            {" "}again
          </h1>

          {/* Subheadline */}
          <p className="mt-6 max-w-2xl text-pretty text-lg text-muted-foreground md:text-xl">
            Monitor your websites every few minutes. Get instant alerts via Email and Slack when your site goes down. 
            Simple, reliable, and always watching.
          </p>

          {/* CTAs */}
          <div className="mt-10 flex flex-col gap-4 sm:flex-row">
            <Button size="lg" asChild className="gap-2">
              <Link href="/monitor">
                Start Monitoring Free
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link href="#how-it-works">See How It Works</Link>
            </Button>
          </div>

          {/* Stats */}
          <div className="mt-16 grid grid-cols-3 gap-8 border-t border-border pt-10 md:gap-16">
            <div className="flex flex-col items-center gap-1">
              <span className="text-2xl font-bold text-primary md:text-3xl">99.9%</span>
              <span className="text-xs text-muted-foreground md:text-sm">Uptime SLA</span>
            </div>
            <div className="flex flex-col items-center gap-1">
              <span className="text-2xl font-bold text-primary md:text-3xl">{"<"}30s</span>
              <span className="text-xs text-muted-foreground md:text-sm">Alert Speed</span>
            </div>
            <div className="flex flex-col items-center gap-1">
              <span className="text-2xl font-bold text-primary md:text-3xl">24/7</span>
              <span className="text-xs text-muted-foreground md:text-sm">Monitoring</span>
            </div>
          </div>
        </div>

        {/* Feature highlights */}
        <div className="mt-20 grid gap-6 md:grid-cols-3">
          <div className="group rounded-xl border border-border bg-card p-6 transition-colors hover:border-primary/50">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
              <Zap className="h-6 w-6 text-primary" />
            </div>
            <h3 className="text-lg font-semibold">Lightning Fast Checks</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              Monitor every 5 minutes with HTTP status checks. Know immediately when something breaks.
            </p>
          </div>

          <div className="group rounded-xl border border-border bg-card p-6 transition-colors hover:border-primary/50">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
              <Bell className="h-6 w-6 text-primary" />
            </div>
            <h3 className="text-lg font-semibold">Multi-Channel Alerts</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              Get notified via Email and Slack webhooks. Never miss a critical outage again.
            </p>
          </div>

          <div className="group rounded-xl border border-border bg-card p-6 transition-colors hover:border-primary/50">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
              <Shield className="h-6 w-6 text-primary" />
            </div>
            <h3 className="text-lg font-semibold">Reliable Infrastructure</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              Built on Node.js and Express with cron jobs. Rock-solid monitoring you can trust.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
