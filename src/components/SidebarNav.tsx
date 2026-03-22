'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  DollarSign,
  TrendingUp,
  Banknote,
  Building2,
  Package,
  FileText,
  Upload,
  History,
  BookOpen,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { ExternalDataIndicators } from '@/components/ExternalDataIndicators'

const navItems = [
  { href: '/dashboard', label: 'Resumen', icon: LayoutDashboard },
  { href: '/sales', label: 'Ventas', icon: DollarSign },
  { href: '/profitability', label: 'Rentabilidad', icon: TrendingUp },
  { href: '/cashflow', label: 'Flujo', icon: Banknote },
  { href: '/capital', label: 'Capital', icon: Building2 },
  { href: '/inventory', label: 'Inventario', icon: Package },
  { href: '/report', label: 'Reporte', icon: FileText },
]

const utilityNavItems = [
  { href: '/upload', label: 'Subir', icon: Upload },
  { href: '/upload/history', label: 'Historial', icon: History },
  { href: '/catalog', label: 'Catálogo', icon: BookOpen },
]

export function SidebarNav() {
  const pathname = usePathname()

  const isActive = (href: string) => {
    if (href === '/dashboard') {
      return pathname === '/' || pathname === '/dashboard'
    }
    return pathname.startsWith(href)
  }

  return (
    <aside className="group fixed left-0 top-0 h-screen w-12 hover:w-48 bg-background border-r transition-all duration-200 flex flex-col z-40">
      {/* Logo */}
      <div className="p-3 border-b">
        <div className="flex items-center gap-2">
          <span className="text-lg font-bold text-primary">IM</span>
          <span className="hidden group-hover:inline text-lg font-bold text-primary">
            MERMEX
          </span>
        </div>
      </div>

      {/* Main navigation */}
      <nav className="flex-1 py-4 overflow-y-auto">
        <ul className="space-y-1 px-2">
          {navItems.map((item) => {
            const Icon = item.icon
            const active = isActive(item.href)

            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={cn(
                    'flex items-center gap-3 px-2 py-2 rounded-md transition-colors',
                    active
                      ? 'text-primary bg-accent border-l-2 border-primary'
                      : 'text-muted-foreground hover:text-foreground hover:bg-accent'
                  )}
                >
                  <Icon className="size-5 shrink-0" />
                  <span className="hidden group-hover:inline text-sm">
                    {item.label}
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>

        {/* Separator */}
        <div className="my-4 mx-2 border-t" />

        {/* Utility navigation */}
        <ul className="space-y-1 px-2">
          {utilityNavItems.map((item) => {
            const Icon = item.icon
            const active = isActive(item.href)

            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={cn(
                    'flex items-center gap-3 px-2 py-2 rounded-md transition-colors',
                    active
                      ? 'text-primary bg-accent border-l-2 border-primary'
                      : 'text-muted-foreground hover:text-foreground hover:bg-accent'
                  )}
                >
                  <Icon className="size-5 shrink-0" />
                  <span className="hidden group-hover:inline text-sm">
                    {item.label}
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>

      {/* External data indicators at bottom */}
      <div className="p-2 border-t">
        <div className="hidden group-hover:block">
          <ExternalDataIndicators />
        </div>
      </div>
    </aside>
  )
}
