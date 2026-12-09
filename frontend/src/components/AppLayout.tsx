import { ChartPie, House, Plus, ReceiptText, Settings } from 'lucide-react'
import { useState } from 'react'
import { NavLink, Outlet, useLocation, useSearchParams } from 'react-router'
import { ExpenseDialog } from '@/expenses/ExpenseDialog'
import { defaultDateInMonth, isValidMonth } from '@/lib/dates'
import { cn } from '@/lib/utils'

const navItems = [
  { to: '/', label: 'Übersicht', icon: House, end: true },
  { to: '/ausgaben', label: 'Ausgaben', icon: ReceiptText, end: false },
  { to: '/statistik', label: 'Statistik', icon: ChartPie, end: false },
  { to: '/einstellungen', label: 'Einstellungen', icon: Settings, end: false },
]

/**
 * Grundlayout: auf dem Handy eine Navigationsleiste unten,
 * ab Tablet-Breite eine Seitenleiste links.
 */
export function AppLayout() {
  const [addOpen, setAddOpen] = useState(false)
  const { pathname } = useLocation()
  const [searchParams] = useSearchParams()

  // Wird in der Übersicht oder Ausgabenliste ein anderer Monat angezeigt, schlägt die Schnelleingabe ein Datum in diesem Monat vor
  const shownMonth = pathname === '/' || pathname === '/ausgaben' ? searchParams.get('monat') : null
  const defaultDate = isValidMonth(shownMonth) ? defaultDateInMonth(shownMonth) : undefined

  return (
    <div className="min-h-dvh md:flex">
      <aside className="hidden w-56 shrink-0 border-r bg-muted/40 md:block">
        <div className="sticky top-0 flex flex-col gap-1 p-4">
          <p className="mb-4 px-3 text-lg font-semibold">Ausgabenrechner</p>
          {navItems.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground',
                  isActive && 'bg-accent text-foreground',
                )
              }
            >
              <Icon className="size-4" />
              {label}
            </NavLink>
          ))}
        </div>
      </aside>

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 pt-6 pb-40 md:pb-28">
        <Outlet />
      </main>

      {/* Beim Import liegt unten die Import-Leiste, dort würde der Knopf stören */}
      {pathname !== '/import' && (
      <button
        type="button"
        aria-label="Ausgabe hinzufügen"
        onClick={() => setAddOpen(true)}
        className="fixed right-4 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-40 flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition-transform hover:scale-105 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none md:right-8 md:bottom-8"
      >
        <Plus className="size-6" />
      </button>
      )}
      <ExpenseDialog open={addOpen} onOpenChange={setAddOpen} defaultDate={defaultDate} />

      <nav
        aria-label="Hauptnavigation"
        className="fixed inset-x-0 bottom-0 grid grid-cols-4 border-t bg-background pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        {navItems.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              cn(
                'flex flex-col items-center gap-1 py-2 text-xs text-muted-foreground',
                isActive && 'font-medium text-foreground',
              )
            }
          >
            <Icon className="size-5" />
            {label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
