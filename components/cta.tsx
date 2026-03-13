import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"

export function CTA() {
  return (
    <section id="pricing" className="border-t border-border py-24">
      <div className="mx-auto max-w-6xl px-6">
        <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-8 md:p-16">
          {/* Background decoration */}
          <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-primary/10 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 -left-20 h-64 w-64 rounded-full bg-primary/5 blur-3xl" />
          
          <div className="relative flex flex-col items-center text-center">
            <span className="text-sm font-medium text-primary">Get Started Today</span>
            <h2 className="mt-3 max-w-2xl text-balance text-3xl font-bold tracking-tight md:text-4xl">
              Start monitoring your websites in minutes
            </h2>
            <p className="mt-4 max-w-xl text-muted-foreground">
              No credit card required. Add your first site and configure alerts in under 2 minutes.
            </p>
            
            <div className="mt-8 flex flex-col gap-4 sm:flex-row">
              <Button size="lg" asChild className="gap-2">
                <Link href="/monitor">
                  Open Dashboard
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link href="https://github.com" target="_blank">View on GitHub</Link>
              </Button>
            </div>

            {/* Tech stack badges */}
            <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
              <span className="rounded-full border border-border bg-secondary px-3 py-1 text-xs text-muted-foreground">Node.js</span>
              <span className="rounded-full border border-border bg-secondary px-3 py-1 text-xs text-muted-foreground">Express</span>
              <span className="rounded-full border border-border bg-secondary px-3 py-1 text-xs text-muted-foreground">Nodemailer</span>
              <span className="rounded-full border border-border bg-secondary px-3 py-1 text-xs text-muted-foreground">Slack Webhook</span>
              <span className="rounded-full border border-border bg-secondary px-3 py-1 text-xs text-muted-foreground">Cron Jobs</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
