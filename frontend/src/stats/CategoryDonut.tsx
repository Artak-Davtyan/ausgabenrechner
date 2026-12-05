import { Pie, PieChart } from 'recharts'
import { formatCents } from '@/lib/money'
import { cn } from '@/lib/utils'

interface Slice {
  categoryId: number
  name: string
  color: string
  totalCents: number
}

const SIZE = 208

/** Ring-Diagramm der Kategorien mit der Gesamtsumme in der Mitte */
export function CategoryDonut({ slices, totalCents, dimmed }: { slices: Slice[]; totalCents: number; dimmed?: boolean }) {
  const data = slices.map((s) => ({ name: s.name, value: s.totalCents, fill: s.color }))
  return (
    <div
      className={cn('relative shrink-0', dimmed && 'opacity-50')}
      style={{ width: SIZE, height: SIZE }}
      role="img"
      aria-label={`Ausgaben nach Kategorie, gesamt ${formatCents(totalCents)}`}
    >
      <PieChart width={SIZE} height={SIZE}>
        <Pie
          data={data}
          dataKey="value"
          nameKey="name"
          innerRadius="72%"
          outerRadius="100%"
          paddingAngle={data.length > 1 ? 2 : 0}
          cornerRadius={3}
          stroke="none"
          startAngle={90}
          endAngle={-270}
          isAnimationActive={false}
        />
      </PieChart>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-sm text-muted-foreground">Gesamt</span>
        <span className="text-2xl font-semibold tabular-nums" data-testid="month-total">
          {formatCents(totalCents)}
        </span>
      </div>
    </div>
  )
}
