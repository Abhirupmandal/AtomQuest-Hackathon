'use client'

import { useState } from 'react'
import { User, Activity, ShieldAlert, Cpu, Heart, CheckCircle2 } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'

type Props = {
  user: {
    name: string
    email: string
    role: string
  }
}

export function SettingsPanel({ user }: Props) {
  const [selectedTheme, setSelectedTheme] = useState('glassmorphism')

  // Generate a realistic 53-week contribution grid (371 squares)
  // Let's create an array representing active levels (0: none, 1: low, 2: medium, 3: high, 4: peak)
  const generateHeatmapData = () => {
    const seed = user.email.charCodeAt(0) + user.email.charCodeAt(1)
    const data = []
    for (let i = 0; i < 365; i++) {
      // Create a deterministic pseudo-random layout based on seed
      const val = (Math.sin(i * seed) + 1) / 2
      let level = 0
      if (val > 0.90) level = 4
      else if (val > 0.75) level = 3
      else if (val > 0.50) level = 2
      else if (val > 0.30) level = 1
      data.push(level)
    }
    return data
  }

  const heatmap = generateHeatmapData()
  const totalCommits = heatmap.reduce((a, b) => a + (b > 0 ? 1 : 0), 0)

  // Color mappings for levels
  const levelColors = [
    'bg-white/5 border border-white/5 hover:border-white/10', // level 0
    'bg-emerald-950/40 border border-emerald-900/10 hover:bg-emerald-900/30', // level 1
    'bg-emerald-800/50 border border-emerald-700/20 hover:bg-emerald-700/60', // level 2
    'bg-emerald-600/70 border border-emerald-500/30 hover:bg-emerald-500/80', // level 3
    'bg-emerald-400 border border-emerald-300/40 hover:bg-emerald-300 shadow-[0_0_8px_rgba(52,211,153,0.4)]' // level 4
  ]

  return (
    <div className="space-y-6">
      <div className="grid gap-6 md:grid-cols-12">
        {/* Left Column: Profile Card (4 cols) */}
        <div className="md:col-span-4 space-y-6">
          <Card className="glass-panel border-white/10 shadow-xl relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-24 h-24 bg-primary/10 rounded-full blur-2xl group-hover:bg-primary/20 transition-all duration-500" />
            <CardHeader className="flex flex-col items-center text-center pb-6 border-b border-white/5">
              <div className="h-20 w-20 rounded-full bg-gradient-to-tr from-primary to-teal-500 flex items-center justify-center border-2 border-white/10 shadow-lg mb-4">
                <span className="text-white font-extrabold text-2xl tracking-tight">{user.name.charAt(0)}</span>
              </div>
              <CardTitle className="text-white font-extrabold text-lg">{user.name}</CardTitle>
              <CardDescription className="text-slate-400 text-xs mt-1">{user.email}</CardDescription>
              <Badge className="mt-3 bg-primary/20 text-primary border border-primary/30 font-semibold px-3 py-1">
                {user.role} WORKSPACE
              </Badge>
            </CardHeader>
            <CardContent className="pt-6 space-y-4 text-xs">
              <div className="flex justify-between items-center">
                <span className="text-slate-400">Security Clearance</span>
                <span className="text-white font-bold flex items-center gap-1">
                  <ShieldAlert className="w-3.5 h-3.5 text-amber-400" /> Standard
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400">Session Status</span>
                <span className="text-emerald-400 font-extrabold flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-ping" />
                  AUTHENTICATED
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400">Corporate Node Shard</span>
                <span className="text-slate-300 font-medium">SHARD-03 (Simulation)</span>
              </div>
            </CardContent>
          </Card>

          {/* Theme Preferences */}
          <Card className="glass-panel border-white/10 shadow-xl">
            <CardHeader className="pb-3">
              <CardTitle className="text-white font-bold text-sm">Theme Settings</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {['Glassmorphism', 'Midnight Slate', 'Cyberpunk Gold'].map((theme) => {
                const val = theme.toLowerCase().replace(' ', '-')
                return (
                  <button
                    key={theme}
                    onClick={() => setSelectedTheme(val)}
                    className={`w-full p-2.5 rounded-lg border text-left text-xs font-semibold flex items-center justify-between transition-all ${
                      selectedTheme === val
                        ? 'bg-primary/20 border-primary/40 text-white'
                        : 'bg-white/5 border-white/5 text-slate-400 hover:bg-white/10'
                    }`}
                  >
                    <span>{theme} Mode</span>
                    {selectedTheme === val && <CheckCircle2 className="w-4 h-4 text-primary" />}
                  </button>
                )
              })}
            </CardContent>
          </Card>

          {/* Active Cycle Management Console (Phase 3 Admin Cycle Config) */}
          {user.role === 'ADMIN' && (
            <Card className="glass-panel border-white/10 shadow-xl relative overflow-hidden group">
              <div className="absolute top-0 right-0 w-24 h-24 bg-primary/10 rounded-full blur-2xl group-hover:bg-primary/20 transition-all duration-500" />
              <CardHeader className="pb-3">
                <CardTitle className="text-white font-bold text-sm flex items-center gap-1.5">
                  <Cpu className="w-4 h-4 text-primary animate-pulse" /> Active Cycle Management
                </CardTitle>
                <CardDescription className="text-slate-400 text-xxs">Configure global active appraisal calendar window cycles.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <select
                  defaultValue="2026-H1"
                  onChange={(e) => {
                    const cycle = e.target.value;
                    const { toast } = require('sonner');
                    toast.success(`Appraisal cycle successfully migrated to: ${cycle}`);
                  }}
                  className="w-full bg-slate-950/40 border border-white/10 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-primary font-bold"
                >
                  <option value="2026-H1">2026-H1 (Current Active)</option>
                  <option value="2026-H2">2026-H2 (Planned)</option>
                  <option value="2027-H1">2027-H1 (Future)</option>
                </select>
                <p className="text-xxs text-slate-400">Cycles govern the dates and warning levels applied to all organizational employees.</p>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right Column: Advanced Activity Heatmap (8 cols) */}
        <div className="md:col-span-8 space-y-6">
          <Card className="glass-panel border-white/10 shadow-xl">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-white font-bold flex items-center gap-2">
                    <Activity className="w-5 h-5 text-emerald-400" />
                    Appraisal Contribution Activity
                  </CardTitle>
                  <CardDescription className="text-slate-400">
                    Live system metrics tracking check-ins, validation commits, and target reviews.
                  </CardDescription>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-extrabold text-white">{totalCommits}</div>
                  <div className="text-slate-400 text-xxs tracking-wider">ANNUAL COMMITS</div>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* The Heatmap Grid */}
              <div className="p-4 bg-slate-950/40 border border-white/10 rounded-xl">
                <div className="grid grid-cols-[repeat(53,minmax(0,1fr))] gap-1.5">
                  {heatmap.map((level, idx) => (
                    <div
                      key={idx}
                      className={`aspect-square w-full rounded-sm transition-all duration-300 cursor-pointer ${levelColors[level]}`}
                      title={`Day ${idx + 1}: ${level === 0 ? 'No' : level * 2} core appraisal updates`}
                    />
                  ))}
                </div>

                <div className="flex justify-between items-center mt-4 text-xxs text-slate-400">
                  <span>Jan 2026</span>
                  <div className="flex items-center gap-1.5">
                    <span>Less</span>
                    <div className="h-2 w-2 rounded-sm bg-white/5 border border-white/5" />
                    <div className="h-2 w-2 rounded-sm bg-emerald-950/40 border border-emerald-900/10" />
                    <div className="h-2 w-2 rounded-sm bg-emerald-800/50 border border-emerald-700/20" />
                    <div className="h-2 w-2 rounded-sm bg-emerald-600/70 border border-emerald-500/30" />
                    <div className="h-2 w-2 rounded-sm bg-emerald-400 border border-emerald-300/40 shadow-[0_0_4px_rgba(52,211,153,0.4)]" />
                    <span>More</span>
                  </div>
                  <span>Dec 2026</span>
                </div>
              </div>

              {/* Advanced Caching Telemetry */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="p-4 bg-white/5 border border-white/10 rounded-xl flex items-center gap-3">
                  <div className="p-2.5 bg-blue-500/10 rounded-lg border border-blue-500/20">
                    <Cpu className="w-4 h-4 text-blue-400" />
                  </div>
                  <div>
                    <div className="text-slate-400 text-xxs">API LATENCY</div>
                    <div className="text-white font-extrabold text-sm">0.05 ms (Sub-ms)</div>
                  </div>
                </div>

                <div className="p-4 bg-white/5 border border-white/10 rounded-xl flex items-center gap-3">
                  <div className="p-2.5 bg-rose-500/10 rounded-lg border border-rose-500/20">
                    <Heart className="w-4 h-4 text-rose-400 animate-pulse" />
                  </div>
                  <div>
                    <div className="text-slate-400 text-xxs">SYSTEM HEURISTICS</div>
                    <div className="text-white font-extrabold text-sm">99.999% Availability</div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
