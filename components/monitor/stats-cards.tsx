import { Activity, CheckCircle, XCircle, Clock } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import type { Site } from "@/lib/store"

interface StatsCardsProps {
  sites: Site[]
}

export function StatsCards({ sites }: StatsCardsProps) {
  const totalSites = sites.length
  const sitesUp = sites.filter(s => s.status === "up").length
  const sitesDown = sites.filter(s => s.status === "down").length
  const avgResponseTime = sites.reduce((acc, s) => {
    if (s.responseTime) return acc + s.responseTime
    return acc
  }, 0) / (sites.filter(s => s.responseTime).length || 1)

  const stats = [
    {
      title: "Total Sites",
      value: totalSites,
      icon: Activity,
      color: "text-foreground"
    },
    {
      title: "Sites Online",
      value: sitesUp,
      icon: CheckCircle,
      color: "text-primary"
    },
    {
      title: "Sites Down",
      value: sitesDown,
      icon: XCircle,
      color: "text-destructive"
    },
    {
      title: "Avg Response",
      value: `${Math.round(avgResponseTime)}ms`,
      icon: Clock,
      color: "text-muted-foreground"
    }
  ]

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {stats.map((stat) => (
        <Card key={stat.title}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {stat.title}
            </CardTitle>
            <stat.icon className={`h-4 w-4 ${stat.color}`} />
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${stat.color}`}>{stat.value}</div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
