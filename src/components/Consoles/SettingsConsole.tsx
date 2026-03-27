import React, { useState } from 'react';
import { 
  Settings, 
  Key, 
  Palette, 
  Bell, 
  Shield, 
  HelpCircle,
  Save,
  Moon,
  Sun,
  Monitor,
  CheckCircle2,
  AlertCircle,
  Cpu,
  Loader2,
  User,
  Smartphone,
  Globe,
  Lock
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { motion } from 'motion/react';
import { toast } from 'sonner';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/card';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Switch } from '../ui/switch';
import { Separator } from '../ui/separator';
import { Badge } from '../ui/badge';
import { RadioGroup, RadioGroupItem } from '../ui/radio-group';

export function SettingsConsole() {
  const [theme, setTheme] = useState('system');
  const [apiKey, setApiKey] = useState('••••••••••••••••••••••••••••••••');
  const [isSaving, setIsSaving] = useState(false);
  const [notifications, setNotifications] = useState({
    process: true,
    system: false,
    security: true
  });

  const handleSave = () => {
    setIsSaving(true);
    setTimeout(() => {
      setIsSaving(false);
      toast.success("Settings saved successfully");
    }, 1000);
  };

  return (
    <div className="h-full flex flex-col bg-background overflow-y-auto custom-scrollbar">
      <div className="max-w-4xl mx-auto w-full p-4 lg:p-8 space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
            <p className="text-muted-foreground">Configure your workspace and system preferences.</p>
          </div>
          <Button 
            onClick={handleSave} 
            disabled={isSaving}
            className="rounded-none px-6 gap-2 shadow-lg shadow-primary/20 text-xs font-black uppercase tracking-widest h-10"
          >
            {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Save Changes
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-8">
          {/* Account & Security */}
          <Card className="rounded-none border-none bg-secondary/30">
            <CardHeader className="p-6 pb-2">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-none bg-primary/10 flex items-center justify-center">
                  <Shield className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <CardTitle className="text-xs font-black uppercase tracking-widest">Security & Access</CardTitle>
                  <CardDescription className="text-[10px] uppercase tracking-tighter">Manage your API keys and authentication settings.</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-6 pt-4 space-y-4">
              <div className="space-y-3">
                <div className="space-y-1">
                  <Label htmlFor="api-key" className="text-[10px] font-black uppercase tracking-widest px-1">Gemini API Key</Label>
                  <div className="relative">
                    <Input 
                      id="api-key"
                      type="password"
                      value={apiKey}
                      onChange={(e) => setApiKey(e.target.value)}
                      className="rounded-none pr-20 h-10 text-xs"
                    />
                    <div className="absolute right-1 top-1/2 -translate-y-1/2">
                      <Badge variant="outline" className="rounded-none text-green-600 border-green-200 bg-green-50 text-[8px] font-black uppercase tracking-widest">Verified</Badge>
                    </div>
                  </div>
                  <p className="text-[9px] text-muted-foreground uppercase font-bold tracking-tighter">Your key is encrypted and stored securely.</p>
                </div>
              </div>
              <Separator className="bg-border/50" />
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="text-xs font-black uppercase tracking-widest">Two-Factor Auth</Label>
                  <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-tighter">Add an extra layer of security to your account.</p>
                </div>
                <Switch checked={true} className="rounded-none" />
              </div>
            </CardContent>
          </Card>

          {/* Appearance */}
          <Card className="rounded-none border-none bg-secondary/30">
            <CardHeader className="p-6 pb-2">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-none bg-purple-500/10 flex items-center justify-center">
                  <Palette className="w-5 h-5 text-purple-600" />
                </div>
                <div>
                  <CardTitle className="text-xs font-black uppercase tracking-widest">Appearance</CardTitle>
                  <CardDescription className="text-[10px] uppercase tracking-tighter">Customize how the interface looks and feels.</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-6 pt-4">
              <RadioGroup defaultValue={theme} onValueChange={setTheme} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {[
                  { id: 'light', label: 'Light', icon: Sun, desc: 'Clean and bright' },
                  { id: 'dark', label: 'Dark', icon: Moon, desc: 'Easy on the eyes' },
                  { id: 'system', label: 'System', icon: Monitor, desc: 'Follows OS' },
                ].map((t) => (
                  <div key={t.id}>
                    <RadioGroupItem value={t.id} id={t.id} className="peer sr-only" />
                    <Label
                      htmlFor={t.id}
                      className="flex flex-col items-center justify-between rounded-none border-2 border-transparent bg-background/50 p-4 hover:bg-background hover:border-primary/20 peer-data-[state=checked]:border-primary peer-data-[state=checked]:bg-background transition-all cursor-pointer"
                    >
                      <t.icon className={cn("w-6 h-6 mb-2", theme === t.id ? "text-primary" : "text-muted-foreground")} />
                      <span className="font-black text-[10px] uppercase tracking-widest">{t.label}</span>
                      <span className="text-[8px] text-muted-foreground mt-1 uppercase font-bold tracking-tighter">{t.desc}</span>
                    </Label>
                  </div>
                ))}
              </RadioGroup>
            </CardContent>
          </Card>

          {/* Notifications */}
          <Card className="rounded-none border-none bg-secondary/30">
            <CardHeader className="p-6 pb-2">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-none bg-orange-500/10 flex items-center justify-center">
                  <Bell className="w-5 h-5 text-orange-600" />
                </div>
                <div>
                  <CardTitle className="text-xs font-black uppercase tracking-widest">Notifications</CardTitle>
                  <CardDescription className="text-[10px] uppercase tracking-tighter">Control when and how you receive alerts.</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-6 pt-4 space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="text-xs font-black uppercase tracking-widest">Process Completion</Label>
                  <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-tighter">Notify when long-running tasks are finished.</p>
                </div>
                <Switch 
                  checked={notifications.process} 
                  onCheckedChange={(v) => setNotifications({...notifications, process: v})} 
                  className="rounded-none"
                />
              </div>
              <Separator className="bg-border/50" />
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="text-xs font-black uppercase tracking-widest">System Alerts</Label>
                  <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-tighter">Receive updates about system health and maintenance.</p>
                </div>
                <Switch 
                  checked={notifications.system} 
                  onCheckedChange={(v) => setNotifications({...notifications, system: v})} 
                  className="rounded-none"
                />
              </div>
              <Separator className="bg-border/50" />
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="text-xs font-black uppercase tracking-widest">Security Alerts</Label>
                  <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-tighter">Important notifications about your account security.</p>
                </div>
                <Switch 
                  checked={notifications.security} 
                  onCheckedChange={(v) => setNotifications({...notifications, security: v})} 
                  className="rounded-none"
                />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Footer Info */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 py-8 text-[10px] text-muted-foreground uppercase tracking-widest border-t border-border/50">
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-green-500" />
              System Online
            </div>
            <div>Latency: 12ms</div>
          </div>
          <div>Nexus OS v2.4.0 • © 2026</div>
        </div>
      </div>
    </div>
  );
}
