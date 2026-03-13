import { Plus, PlayCircle, AlertTriangle, CheckCircle } from "lucide-react"

const steps = [
  {
    step: "01",
    icon: Plus,
    title: "Add Your Sites",
    description: "Enter the URLs you want to monitor. Configure check intervals and alert preferences."
  },
  {
    step: "02",
    icon: PlayCircle,
    title: "We Start Monitoring",
    description: "Our cron jobs check your sites every 5 minutes with HTTP requests."
  },
  {
    step: "03",
    icon: AlertTriangle,
    title: "Detect Issues",
    description: "If status code is not 200, we immediately flag the site as down."
  },
  {
    step: "04",
    icon: CheckCircle,
    title: "Get Alerted",
    description: "Receive instant notifications via Email or Slack webhook."
  }
]

export function HowItWorks() {
  return (
    <section id="how-it-works" className="border-t border-border bg-secondary/30 py-24">
      <div className="mx-auto max-w-6xl px-6">
        <div className="text-center">
          <span className="text-sm font-medium text-primary">How It Works</span>
          <h2 className="mt-3 text-balance text-3xl font-bold tracking-tight md:text-4xl">
            Simple monitoring in 4 steps
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-muted-foreground">
            Set up monitoring in minutes. No complex configuration required.
          </p>
        </div>

        <div className="mt-16 grid gap-8 md:grid-cols-2 lg:grid-cols-4">
          {steps.map((step, index) => (
            <div key={step.step} className="relative">
              {/* Connector line */}
              {index < steps.length - 1 && (
                <div className="absolute right-0 top-12 hidden h-px w-full translate-x-1/2 bg-border lg:block" />
              )}
              
              <div className="relative flex flex-col items-center text-center">
                <div className="relative">
                  <div className="flex h-24 w-24 items-center justify-center rounded-2xl border border-border bg-card">
                    <step.icon className="h-10 w-10 text-primary" />
                  </div>
                  <span className="absolute -right-2 -top-2 flex h-8 w-8 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                    {step.step}
                  </span>
                </div>
                <h3 className="mt-6 text-lg font-semibold">{step.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{step.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
