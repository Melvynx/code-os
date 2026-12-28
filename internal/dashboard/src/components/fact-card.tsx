import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

export function FactCard({ label, value, hint }: Readonly<{ label: string; value: string; hint?: string }>) {
  return (
    <Card size="sm">
      <CardHeader>
        <CardDescription className="text-sm">{label}</CardDescription>
        <CardTitle className="[overflow-wrap:anywhere] text-sm">{value}</CardTitle>
        {hint ? <CardDescription className="text-xs [overflow-wrap:anywhere]">{hint}</CardDescription> : null}
      </CardHeader>
    </Card>
  )
}
