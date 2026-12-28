import { useState } from "react"
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts"

import type { HostSample } from "@/api/machine"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"

const config = {
  cpu: { label: "CPU", color: "var(--info)" },
  memory: { label: "Memory", color: "var(--memory)" },
  steal: { label: "Steal", color: "var(--muted-foreground)" },
}
const windows = { "15m": 15, "1h": 60, "6h": 360 }
const time = new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" })

export function hostPoints(samples: HostSample[], minutes: number) {
  const end = Date.parse(samples.at(-1)?.at ?? "")
  const rows = []
  let previous = 0
  for (const s of samples) {
    const at = Date.parse(s.at)
    if (at < end - minutes * 60_000) continue
    if (previous && at - previous > 90_000) rows.push({ at: previous + 1, cpu: null, memory: null, steal: null })
    rows.push({ at, cpu: s.cpu, memory: (s.memoryUsed / s.memoryTotal) * 100, steal: s.steal })
    previous = at
  }
  return rows
}

export function saturated(samples: HostSample[]) {
  const end = samples.at(-1)
  if (!end) return false
  const until = Date.parse(end.at)
  let previous = until
  for (let i = samples.length - 1; i >= 0; i--) {
    const sample = samples[i]!
    const at = Date.parse(sample.at)
    if (previous - at > 90_000 || sample.cpu == null || sample.steal == null || sample.cpu + sample.steal < 95)
      return false
    if (until - at >= 120_000) return true
    previous = at
  }
  return false
}

export function HostHistory({ samples }: { samples: HostSample[] }) {
  const [range, setRange] = useState<keyof typeof windows>("15m")
  const rows = hostPoints(samples, windows[range])
  const end = rows.at(-1)?.at ?? 0
  const start = end - windows[range] * 60_000
  const first = rows[0]?.at ?? end
  const ticks = Array.from({ length: 5 }, (_, index) => start + ((end - start) * index) / 4)
  const coverage = Math.floor((end - first) / 60_000)
  return (
    <Card className="min-w-0 gap-3">
      <CardHeader className="flex flex-wrap items-center justify-between gap-2">
        <CardTitle asChild>
          <h2>Resource history</h2>
        </CardTitle>
        <ToggleGroup
          type="single"
          spacing={0}
          variant="outline"
          value={range}
          aria-label="History window"
          onValueChange={(v) => {
            if (Object.hasOwn(windows, v)) setRange(v as keyof typeof windows)
          }}
        >
          {Object.keys(windows).map((key) => (
            <ToggleGroupItem key={key} value={key}>
              {key}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </CardHeader>
      <CardContent className="flex min-w-0 flex-col gap-4">
        <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-2">
            <span className="h-0.5 w-4 bg-info" />
            CPU
          </span>
          <span className="flex items-center gap-2">
            <span className="h-0.5 w-4 bg-memory" />
            Memory
          </span>
          <span className="flex items-center gap-2">
            <span className="w-4 border-t border-dashed border-muted-foreground" />
            Steal
          </span>
          <span className="ms-auto hidden sm:inline">← → Inspect readings</span>
        </div>
        {first - start > 90_000 && (
          <p className="text-xs text-muted-foreground">
            {coverage ? coverage + " min of history" : "Less than 1 min of history"} · Since {time.format(first)}
          </p>
        )}
        {rows.length < 2 ? (
          <p role="status" className="py-12 text-sm text-muted-foreground">
            Waiting for the next server sample…
          </p>
        ) : (
          <ChartContainer
            config={config}
            className="h-44 w-full aspect-auto"
            aria-label="Server utilization in percent"
          >
            <AreaChart
              accessibilityLayer
              aria-label="VPS history in percent. Use left and right arrows to inspect readings."
              data={rows}
              margin={{ top: 6, right: 12, left: 0, bottom: 0 }}
            >
              <CartesianGrid vertical={false} strokeDasharray="3 4" />
              <XAxis
                dataKey="at"
                type="number"
                domain={[start, end]}
                ticks={ticks}
                allowDataOverflow
                tickFormatter={(at) => time.format(at)}
                tickLine={false}
                axisLine={false}
                minTickGap={24}
                tickMargin={10}
              />
              <YAxis width={44} domain={[0, 100]} tickFormatter={(v) => v + "%"} axisLine={false} tickLine={false} />
              <ChartTooltip
                isAnimationActive={false}
                content={
                  <ChartTooltipContent
                    role="status"
                    aria-atomic="true"
                    labelFormatter={(_, payload) => new Date(payload[0]?.payload.at).toLocaleTimeString()}
                    formatter={(value, name, item) => (
                      <span className="flex w-full justify-between gap-4">
                        <span>{config[name as keyof typeof config]?.label ?? item.name}</span>
                        <strong>{Number(value).toFixed(1)}%</strong>
                      </span>
                    )}
                  />
                }
              />
              {(["cpu", "memory", "steal"] as const).map((key) => (
                <Area
                  key={key}
                  type="linear"
                  dataKey={key}
                  stroke={config[key].color}
                  strokeWidth={key === "steal" ? 1 : 2}
                  fill={config[key].color}
                  fillOpacity={key === "cpu" ? 0.12 : 0}
                  strokeDasharray={key === "steal" ? "4 3" : undefined}
                  isAnimationActive={false}
                  dot={false}
                  activeDot={{ r: 3 }}
                />
              ))}
            </AreaChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  )
}
