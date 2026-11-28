import { NavLink, Link, useLocation, Outlet } from 'react-router-dom'
import { Plus, AlertTriangle } from 'lucide-react'
import { useEffect } from 'react'
import { useStore } from '@/core/store'
import { navItems, mobileNavItems } from '@/modules'
import { BackupReminder } from '@/modules/settings/api'
import { SyncBadge, useSync } from '@/modules/sync/api'

export default function Layout() {
  const { db, storageError } = useStore()
  const loc = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [loc.pathname])
  const onSale = loc.pathname === '/ventas/nueva'
  const extra = navItems.filter(n => !mobileNavItems.includes(n))
  const { status } = useSync()

  return (
    <div className="min-h-dvh lg:pl-64">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-200 bg-white px-4 py-5 dark:border-slate-800 dark:bg-slate-900 lg:flex">
        <div className="mb-6 flex items-center gap-3 px-2">
          <img src="./favicon.svg" className="h-9 w-9" alt="" />
          <div className="min-w-0"><p className="truncate font-bold leading-tight">{db.settings.businessName}</p><p className="text-xs text-slate-500">Gestión comercial</p></div>
        </div>
        <Link to="/ventas/nueva" className="btn-primary mb-4 w-full"><Plus size={18} /> Nueva venta</Link>
        <nav className="space-y-1">
          {navItems.map(n => (
            <NavLink key={n.id} to={n.path} end={n.path === '/'} className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${isActive ? 'bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'}`}>
              <n.icon size={19} /> {n.label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto px-2">{status === 'off' ? <p className="text-xs text-slate-400">Los datos se guardan en este navegador. Hacé respaldos seguido desde Ajustes.</p> : <SyncBadge />}</div>
      </aside>

      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-200 bg-white/85 px-4 py-3 backdrop-blur dark:border-slate-800 dark:bg-slate-900/85 lg:hidden">
        <div className="flex min-w-0 items-center gap-2"><img src="./favicon.svg" className="h-8 w-8" alt="" /><span className="truncate font-bold">{db.settings.businessName}</span></div>
        <div className="flex items-center gap-1">
          <span className="mr-1"><SyncBadge compact /></span>
          {extra.map(n => <NavLink key={n.id} to={n.path} className={({ isActive }) => `btn-ghost p-2 ${isActive ? 'text-brand-600' : ''}`} aria-label={n.label} title={n.label}><n.icon size={20} /></NavLink>)}
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-28 pt-5 sm:px-6 lg:pb-10 lg:pt-8">
        {storageError && <div className="mb-4 flex items-center gap-2 rounded-xl bg-rose-50 p-3 text-sm text-rose-700 dark:bg-rose-500/15 dark:text-rose-200"><AlertTriangle size={18} /> {storageError}</div>}
        {loc.pathname === '/' && status === 'off' && <BackupReminder />}
        <Outlet />
      </main>

      {!onSale && <Link to="/ventas/nueva" className="fixed bottom-20 right-4 z-30 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-600 text-white shadow-lg shadow-brand-600/30 active:scale-95 lg:hidden" aria-label="Nueva venta"><Plus size={26} /></Link>}
      <nav className="fixed inset-x-0 bottom-0 z-30 grid border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur dark:border-slate-800 dark:bg-slate-900/95 lg:hidden" style={{ gridTemplateColumns: `repeat(${mobileNavItems.length}, 1fr)` }}>
        {mobileNavItems.map(n => (
          <NavLink key={n.id} to={n.path} end={n.path === '/'} className={({ isActive }) => `flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${isActive ? 'text-brand-600 dark:text-brand-400' : 'text-slate-500'}`}>
            <n.icon size={22} /> {n.label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
