"use client"

import { useState, useCallback } from "react"
import Link from "next/link"
import { Activity, ArrowLeft, RefreshCw, History } from "lucide-react"
import { Button } from "@/components/ui/button"
import { SiteCard } from "@/components/monitor/site-card"
import { AddSiteDialog } from "@/components/monitor/add-site-dialog"
import { SettingsDialog } from "@/components/monitor/settings-dialog"
import { StatsCards } from "@/components/monitor/stats-cards"
import { IncidentTimeline } from "@/components/monitor/incident-timeline"
import { defaultSites, type Site } from "@/lib/store"
import { toast } from "sonner"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

export default function MonitorPage() {
  const [sites, setSites] = useState<Site[]>(defaultSites)
  const [checkingIds, setCheckingIds] = useState<Set<string>>(new Set())
  const [isCheckingAll, setIsCheckingAll] = useState(false)
  const [selectedSiteId, setSelectedSiteId] = useState<string | null>(null)
  const [alertSettings, setAlertSettings] = useState({
    emailEnabled: false,
    emailAddress: "",
    slackEnabled: false,
    slackWebhook: ""
  })

  const selectedSite = sites.find(s => s.id === selectedSiteId)

  const addSite = useCallback((name: string, url: string) => {
    const newSite: Site = {
      id: crypto.randomUUID(),
      name,
      url,
      status: "pending",
      lastChecked: null,
      responseTime: null,
      statusCode: null,
      createdAt: new Date()
    }
    setSites(prev => [...prev, newSite])
    toast.success("Site added", { description: `${name} has been added to monitoring.` })
    
    // Immediately check the new site
    checkSite(newSite.id, [...sites, newSite])
  }, [sites])

  const deleteSite = useCallback((id: string) => {
    setSites(prev => prev.filter(s => s.id !== id))
    toast.success("Site removed", { description: "The site has been removed from monitoring." })
  }, [])

  const checkSite = useCallback(async (id: string, currentSites?: Site[]) => {
    const sitesToUse = currentSites || sites
    const site = sitesToUse.find(s => s.id === id)
    if (!site) return

    setCheckingIds(prev => new Set([...prev, id]))

    try {
      const response = await fetch("/api/check-advanced", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          url: site.url,
          siteId: site.id,
          siteName: site.name
        })
      })

      const data = await response.json()
      
      setSites(prev => prev.map(s => {
        if (s.id === id) {
          const newStatus = data.status === "up" ? "up" : "down"
          
          // Send alert if site went down
          if (newStatus === "down" && s.status !== "down") {
            sendAlert(s, data)
          }
          
          return {
            ...s,
            status: newStatus,
            statusCode: data.checks?.[0]?.statusCode,
            responseTime: data.checks?.[0]?.responseTime,
            lastChecked: new Date()
          }
        }
        return s
      }))
    } catch (error) {
      setSites(prev => prev.map(s => {
        if (s.id === id) {
          return {
            ...s,
            status: "down",
            statusCode: null,
            responseTime: null,
            lastChecked: new Date()
          }
        }
        return s
      }))
    } finally {
      setCheckingIds(prev => {
        const next = new Set(prev)
        next.delete(id)
        return next
      })
    }
  }, [sites])

  const checkAllSites = useCallback(async () => {
    setIsCheckingAll(true)
    for (const site of sites) {
      await checkSite(site.id)
    }
    setIsCheckingAll(false)
    toast.success("All sites checked", { description: `Checked ${sites.length} sites.` })
  }, [sites, checkSite])

  const sendAlert = async (site: Site, data: { status: number; error?: string }) => {
    if (alertSettings.emailEnabled || alertSettings.slackEnabled) {
      try {
        await fetch("/api/alert", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            site,
            data,
            settings: alertSettings
          })
        })
        toast.error("Site down!", { description: `${site.name} is not responding. Alert sent.` })
      } catch {
        toast.error("Site down!", { description: `${site.name} is not responding.` })
      }
    } else {
      toast.error("Site down!", { description: `${site.name} is not responding.` })
    }
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" asChild>
              <Link href="/">
                <ArrowLeft className="h-4 w-4" />
                <span className="sr-only">Back</span>
              </Link>
            </Button>
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
                <Activity className="h-5 w-5 text-primary-foreground" />
              </div>
              <span className="text-lg font-semibold">Monitor Dashboard</span>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            <Button 
              variant="outline" 
              size="sm" 
              className="gap-2"
              onClick={checkAllSites}
              disabled={isCheckingAll || sites.length === 0}
            >
              <RefreshCw className={`h-4 w-4 ${isCheckingAll ? "animate-spin" : ""}`} />
              <span className="hidden sm:inline">Check All</span>
            </Button>
            <SettingsDialog settings={alertSettings} onSave={setAlertSettings} />
            <AddSiteDialog onAdd={addSite} />
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="mx-auto max-w-6xl px-6 py-8">
        {/* Stats */}
        <StatsCards sites={sites} />

        {/* Tabs for Sites and Timeline */}
        <div className="mt-8">
          <Tabs defaultValue="sites" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="sites">
                <Activity className="mr-2 h-4 w-4" />
                Monitored Sites
              </TabsTrigger>
              <TabsTrigger value="timeline">
                <History className="mr-2 h-4 w-4" />
                Incident Timeline
              </TabsTrigger>
            </TabsList>

            {/* Sites Tab */}
            <TabsContent value="sites" className="mt-6">
              {sites.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-16">
                  <Activity className="h-12 w-12 text-muted-foreground" />
                  <h3 className="mt-4 text-lg font-medium">No sites yet</h3>
                  <p className="mt-1 text-sm text-muted-foreground">Add your first site to start monitoring.</p>
                  <div className="mt-6">
                    <AddSiteDialog onAdd={addSite} />
                  </div>
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {sites.map(site => (
                    <div
                      key={site.id}
                      className="cursor-pointer hover:opacity-80 transition-opacity"
                      onClick={() => {
                        setSelectedSiteId(site.id)
                        document.querySelector('[value="timeline"]')?.click?.()
                      }}
                    >
                      <SiteCard
                        site={site}
                        onDelete={deleteSite}
                        onCheck={checkSite}
                        isChecking={checkingIds.has(site.id)}
                      />
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>

            {/* Timeline Tab */}
            <TabsContent value="timeline" className="mt-6">
              {selectedSite ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold">
                      Timeline for {selectedSite.name}
                    </h3>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setSelectedSiteId(null)}
                    >
                      Clear Selection
                    </Button>
                  </div>
                  <IncidentTimeline
                    siteId={selectedSite.id}
                    siteName={selectedSite.name}
                  />
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-16">
                  <History className="h-12 w-12 text-muted-foreground" />
                  <h3 className="mt-4 text-lg font-medium">No site selected</h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Click on a site card to view its incident timeline.
                  </p>
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </main>
    </div>
  )
}
