import { useNavigate } from 'react-router'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { YearStats } from '@/api/stats'
import { formatMonth, SHORT_MONTHS } from '@/lib/dates'
import { formatCentsCompact } from '@/lib/money'
import { ChartTooltip } from './ChartTooltip'

type Row = Record<string, string | number | null>

/**
 * Eine Zeile pro Monat mit einer Spalte pro Kategorie ("c3": Betrag in Cent).
 * Monate nach monthCount bleiben leer, damit Linien nicht auf 0 abfallen.
 */
function toRows(stats: YearStats, monthCount: number, emptyAsNull: boolean): Row[] {
  return SHORT_MONTHS.map((label, index) => {
    const month = `${stats.year}-${String(index + 1).padStart(2, '0')}`
    const row: Row = { label, month, title: formatMonth(month) }
    for (const category of stats.categories) {
      const cents = category.monthlyCents[index]
      row[`c${category.categoryId}`] = index >= monthCount || (emptyAsNull && cents === 0) ? null : cents
    }
    return row
  })
}

const axisTick = { fill: 'currentColor', fontSize: 11 }

function Axes({ padded }: { padded?: boolean } = {}) {
  return (
    <>
      <CartesianGrid vertical={false} stroke="currentColor" strokeOpacity={0.15} />
      <XAxis
        dataKey="label"
        tickLine={false}
        axisLine={false}
        interval={0}
        tick={axisTick}
        padding={padded ? { left: 12, right: 12 } : undefined}
      />
      <YAxis tickFormatter={formatCentsCompact} tickLine={false} axisLine={false} width={64} tick={axisTick} />
    </>
  )
}

/** Gestapelte Balken: Ausgaben pro Monat, aufgeteilt nach Kategorie. Antippen öffnet den Monat. */
export function MonthlyBarChart({ stats }: { stats: YearStats }) {
  const navigate = useNavigate()
  const rows = toRows(stats, 12, true)
  return (
    <div className="h-64 w-full text-muted-foreground" role="img" aria-label={`Ausgaben pro Monat ${stats.year}`}>
      <ResponsiveContainer>
        <BarChart data={rows} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
          {Axes()}
          <Tooltip content={ChartTooltip} cursor={{ fill: 'currentColor', fillOpacity: 0.08 }} />
          {stats.categories.map((category) => (
            <Bar
              key={category.categoryId}
              dataKey={`c${category.categoryId}`}
              name={category.name}
              stackId="monat"
              fill={category.color}
              isAnimationActive={false}
              className="cursor-pointer"
              onClick={(_, index) => navigate(`/?monat=${String(rows[index].month)}`)}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

/** Eine Linie pro Kategorie über das Jahr */
export function CategoryLineChart({ stats, monthCount }: { stats: YearStats; monthCount: number }) {
  const rows = toRows(stats, monthCount, false)
  return (
    <div className="w-full text-muted-foreground" role="img" aria-label={`Verlauf pro Kategorie ${stats.year}`}>
      <ResponsiveContainer height={256}>
        <LineChart data={rows} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          {Axes({ padded: true })}
          <Tooltip content={ChartTooltip} />
          {stats.categories.map((category) => (
            <Line
              key={category.categoryId}
              dataKey={`c${category.categoryId}`}
              name={category.name}
              type="monotone"
              stroke={category.color}
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4 }}
              isAnimationActive={false}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
      <ul className="mt-3 flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs" aria-label="Legende">
        {stats.categories.map((category) => (
          <li key={category.categoryId} className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full" style={{ backgroundColor: category.color }} />
            {category.name}
          </li>
        ))}
      </ul>
    </div>
  )
}
