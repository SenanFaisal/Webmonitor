"use client"

import { useState } from "react"
import { Settings, Mail, MessageSquare } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

interface AlertSettings {
  emailEnabled: boolean
  emailAddress: string
  slackEnabled: boolean
  slackWebhook: string
}

interface SettingsDialogProps {
  settings: AlertSettings
  onSave: (settings: AlertSettings) => void
}

export function SettingsDialog({ settings, onSave }: SettingsDialogProps) {
  const [open, setOpen] = useState(false)
  const [localSettings, setLocalSettings] = useState(settings)

  const handleSave = () => {
    onSave(localSettings)
    setOpen(false)
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="icon">
          <Settings className="h-4 w-4" />
          <span className="sr-only">Settings</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Alert Settings</DialogTitle>
          <DialogDescription>
            Configure how you want to receive downtime alerts.
          </DialogDescription>
        </DialogHeader>
        
        <Tabs defaultValue="email" className="mt-4">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="email" className="gap-2">
              <Mail className="h-4 w-4" />
              Email
            </TabsTrigger>
            <TabsTrigger value="slack" className="gap-2">
              <MessageSquare className="h-4 w-4" />
              Slack
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="email" className="mt-4 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="email-enabled" className="text-base">Enable Email Alerts</Label>
                <p className="text-sm text-muted-foreground">Receive alerts via Nodemailer</p>
              </div>
              <Switch
                id="email-enabled"
                checked={localSettings.emailEnabled}
                onCheckedChange={(checked) => 
                  setLocalSettings({ ...localSettings, emailEnabled: checked })
                }
              />
            </div>
            {localSettings.emailEnabled && (
              <div className="grid gap-2">
                <Label htmlFor="email-address">Email Address</Label>
                <Input
                  id="email-address"
                  type="email"
                  placeholder="your@email.com"
                  value={localSettings.emailAddress}
                  onChange={(e) => 
                    setLocalSettings({ ...localSettings, emailAddress: e.target.value })
                  }
                />
              </div>
            )}
          </TabsContent>
          
          <TabsContent value="slack" className="mt-4 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="slack-enabled" className="text-base">Enable Slack Alerts</Label>
                <p className="text-sm text-muted-foreground">Send alerts to Slack webhook</p>
              </div>
              <Switch
                id="slack-enabled"
                checked={localSettings.slackEnabled}
                onCheckedChange={(checked) => 
                  setLocalSettings({ ...localSettings, slackEnabled: checked })
                }
              />
            </div>
            {localSettings.slackEnabled && (
              <div className="grid gap-2">
                <Label htmlFor="slack-webhook">Webhook URL</Label>
                <Input
                  id="slack-webhook"
                  type="url"
                  placeholder="https://hooks.slack.com/services/..."
                  value={localSettings.slackWebhook}
                  onChange={(e) => 
                    setLocalSettings({ ...localSettings, slackWebhook: e.target.value })
                  }
                />
                <p className="text-xs text-muted-foreground">
                  Create an incoming webhook in your Slack workspace settings.
                </p>
              </div>
            )}
          </TabsContent>
        </Tabs>
        
        <DialogFooter className="mt-6">
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={handleSave}>Save Settings</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
