import type { ReactNode } from "react"

type SectionHeadingProps = {
  id?: string
  eyebrow?: string
  title: string
  description?: string
  action?: ReactNode
  level?: 1 | 2
}

export function SectionHeading({ id, eyebrow, title, description, action, level = 2 }: SectionHeadingProps) {
  const Heading = level === 1 ? "h1" : "h2"

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
      <div className="min-w-0">
        {eyebrow ? <p className="font-mono text-xs uppercase tracking-wider text-muted-foreground">{eyebrow}</p> : null}
        <Heading
          id={id}
          className={level === 1 ? "text-2xl font-semibold tracking-tight" : "text-lg font-medium tracking-tight"}
        >
          {title}
        </Heading>
        {description ? (
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {action}
    </div>
  )
}
