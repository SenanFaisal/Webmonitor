"use client"

import { ExternalLink, MoreVertical, RefreshCw, Trash2 } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { Site } from "@/lib/store"

interface SiteCardProps {
  site: Site
  onDelete: (id: string) => void
  onCheck: (id: string) => void
  isChecking?: boolean
}

export function SiteCard({ site, onDelete, onCheck, isChecking }: SiteCardProps) {
  const statusColors = {
    up: "bg-primary",
    down: "bg-destructive",
    pending: "bg-muted-foreground"
  }

  const statusText = {
    up: "Online",
    down: "Offline",
    pending: "Checking..."
  }

  return (
    <Card className="overflow-hidden transition-colors hover:border-primary/50">
      <CardHeader className="flex flex-row items-start justify-between pb-2">
        <div className="flex items-start gap-3">
          <div className={`mt-1 h-3 w-3 rounded-full ${statusColors[site.status]}`} />
          <div>
            <CardTitle className="text-base font-medium">{site.name}</CardTitle>
            <a 
              href={site.url} 
              target="_blank" 
              rel="noopener noreferrer"
              className="flex items-center gap-1 text-xs text-muted-foreground hover:text-primary"
            >
              {site.url}
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-8 w-8">
              <MoreVertical className="h-4 w-4" />
              <span className="sr-only">Actions</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => onCheck(site.id)} disabled={isChecking}>
              <RefreshCw className="mr-2 h-4 w-4" />
              Check Now
            </DropdownMenuItem>
            <DropdownMenuItem 
              onClick={() => onDelete(site.id)}
              className="text-destructive focus:text-destructive"
            >
              <Trash2 className="mr-2 h-4 w-4" />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-3 gap-4">
          <div>
            <p className="text-xs text-muted-foreground">Status</p>
            <p className={`text-sm font-medium ${site.status === "up" ? "text-primary" : site.status === "down" ? "text-destructive" : ""}`}>
              {statusText[site.status]}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Response</p>
            <p className="text-sm font-medium">
              {site.responseTime ? `${site.responseTime}ms` : "—"}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Last Check</p>
            <p className="text-sm font-medium">
              {site.lastChecked 
                ? new Date(site.lastChecked).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                : "Never"
              }
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
