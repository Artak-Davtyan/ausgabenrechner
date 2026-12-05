import { ChartPie, House, ReceiptText, Settings } from 'lucide-react'
import { NavLink, Outlet } from 'react-router'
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

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 pt-6 pb-24 md:pb-6">
        <Outlet />
      </main>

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
