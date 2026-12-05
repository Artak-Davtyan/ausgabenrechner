import type { LucideIcon } from 'lucide-react'

export function EmptyState({ icon: Icon, text }: { icon: LucideIcon; text: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed px-6 py-16 text-center text-muted-foreground">
      <Icon className="size-8" />
      <p className="text-sm">{text}</p>
    </div>
  )
}
