import { createElement } from 'react'
import { cn } from '@/lib/utils'
import { categoryIcon } from './category-style'

/** Rundes Icon in der Farbe der Kategorie */
export function CategoryBadge({ color, icon, className }: { color: string; icon: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn('flex size-9 shrink-0 items-center justify-center rounded-full text-white', className)}
      style={{ backgroundColor: color }}
    >
      {createElement(categoryIcon(icon), { className: 'size-[55%]' })}
    </span>
  )
}
