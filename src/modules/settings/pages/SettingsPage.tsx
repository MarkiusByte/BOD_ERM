import { useEffect, useState } from 'react'
import { Download, Upload, Lock, Trash2, Store, ShieldCheck, Database, CloudCog } from 'lucide-react'
import { useStore } from '@/core/store'
import { emptyDB } from '@/core/db'
import type { DB } from '@/core/domain'
import { dateTime } from '@/core/format'
import { PageHeader, Field, Modal, Confirm, Toast } from '@/components/ui'
import { hashPin, newSalt, session } from '@/modules/auth/api'
import { SyncSettings } from '@/modules/sync/api'
import { useSettings } from '../api'
import { downloadBackup, readBackup, requestPersistence, storageInfo } from '../backup'

function Section({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return <section className="card p-5"><h2 className="mb-4 flex items-center gap-2 font-semibold"><span className="text-brand-600">{icon}</span>{title}</h2>{children}</section>
}

export default function SettingsPage() {
  const { db, replace, update: updateDb } = useStore()
  const { settings, update } = useSettings()
  const [name, setName] = useState(settings.businessName)
  const [pending, setPending] = useState<DB | null>(null)
  const [wipe, setWipe] = useState(false)
  const [pinModal, setPinModal] = useState(false)
  const [newPin, setNewPin] = useState('')
  const [info, setInfo] = useState<Awaited<ReturnType<typeof storageInfo>>>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [err, setErr] = useState('')

  useEffect(() => { storageInfo().then(setInfo) }, [])
  const counts = `${db.products.length} productos · ${db.customers.length} clientes · ${db.sales.length} ventas · ${db.movements.length} movimientos`

  return (
    <>
      <PageHeader title="Ajustes" />
      <div className="grid gap-4 lg:grid-cols-2">
        <Section icon={<Store size={18} />} title="Negocio">
          <Field label="Nombre del negocio"><div className="flex gap-2"><input className="input" value={name} onChange={e => setName(e.target.value)} /><button className="btn-primary" disabled={!name.trim() || name === settings.businessName} onClick={() => { update({ businessName: name.trim() }); setToast('Guardado') }}>Guardar</button></div></Field>
          <p className="mt-3 text-xs text-slate-500">Moneda: guaraníes (₲). Aparece en los comprobantes que compartís por WhatsApp.</p>
        </Section>

        <Section icon={<Lock size={18} />} title="Seguridad">
          <p className="text-sm text-slate-600 dark:text-slate-300">{settings.pinHash ? 'El sistema pide PIN al abrirse.' : 'No hay PIN configurado: cualquiera con este dispositivo puede entrar.'}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button className="btn-primary" onClick={() => { setNewPin(''); setPinModal(true) }}>{settings.pinHash ? 'Cambiar PIN' : 'Crear PIN'}</button>
            {settings.pinHash && <button className="btn-outline" onClick={() => { session.lock(); location.reload() }}>Bloquear ahora</button>}
            {settings.pinHash && <button className="btn-ghost text-rose-600" onClick={() => { update({ pinHash: undefined, pinSalt: undefined }); setToast('PIN eliminado') }}>Quitar PIN</button>}
          </div>
          {settings.pinHash && <Field label="Bloquear tras inactividad" className="mt-4"><select className="input" value={settings.autoLockMinutes ?? 10} onChange={e => update({ autoLockMinutes: Number(e.target.value) })}><option value={5}>5 minutos</option><option value={10}>10 minutos</option><option value={30}>30 minutos</option><option value={0}>Nunca (solo al cerrar)</option></select></Field>}
          <p className="mt-3 text-xs text-slate-500">El PIN evita que otra persona abra el sistema en tu dispositivo. No cifra los datos: mantené también el bloqueo de pantalla de tu celular y PC.</p>
        </Section>

        <Section icon={<CloudCog size={18} />} title="Sincronización con Google Sheets">
          <SyncSettings onToast={setToast} />
        </Section>

        <Section icon={<Database size={18} />} title="Respaldo y traspaso de datos">
          <p className="text-sm text-slate-600 dark:text-slate-300">Los datos viven solo en este navegador. Exportá un respaldo seguido y guardalo en Drive, WhatsApp o un pendrive. Con el mismo archivo pasás los datos a otro dispositivo.</p>
          <p className="mt-2 text-xs text-slate-500">{counts}<br />Último respaldo: {settings.lastBackup ? dateTime(settings.lastBackup) : 'nunca'}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button className="btn-primary" onClick={() => { const at = new Date().toISOString(); downloadBackup({ ...db, settings: { ...db.settings, lastBackup: at } }); update({ lastBackup: at }); setToast('Respaldo descargado') }}><Download size={16} /> Exportar respaldo</button>
            <label className="btn-outline cursor-pointer"><Upload size={16} /> Importar respaldo<input type="file" accept=".json,application/json" className="hidden" onChange={async e => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; try { setPending(await readBackup(f)); setErr('') } catch (x) { setErr((x as Error).message) } }} /></label>
          </div>
          {err && <p className="mt-2 text-sm text-rose-600">{err}</p>}
        </Section>

        <Section icon={<ShieldCheck size={18} />} title="Almacenamiento">
          {info ? <>
            <p className="text-sm">Usado: <b>{(info.usage / 1024 / 1024).toFixed(2)} MB</b> de {(info.quota / 1024 / 1024 / 1024).toFixed(1)} GB disponibles.</p>
            <p className="mt-1 text-sm">Protección contra borrado automático: <b className={info.persisted ? 'text-emerald-600' : 'text-amber-600'}>{info.persisted ? 'activada' : 'no activada'}</b></p>
            {!info.persisted && <button className="btn-outline mt-3" onClick={async () => { const ok = await requestPersistence(); setInfo(await storageInfo()); setToast(ok ? 'Protección activada' : 'El navegador no la concedió. Instalá la app en la pantalla de inicio y probá de nuevo.') }}>Activar protección</button>}
          </> : <p className="text-sm text-slate-500">No disponible en este navegador.</p>}
          <p className="mt-3 text-xs text-slate-500">Si borrás los datos de navegación o el historial del sitio, se pierde todo lo que no esté respaldado.</p>
          <button className="btn-ghost mt-4 text-rose-600" onClick={() => setWipe(true)}><Trash2 size={16} /> Borrar todos los datos</button>
        </Section>
      </div>

      <Modal open={pinModal} onClose={() => setPinModal(false)} title={settings.pinHash ? 'Cambiar PIN' : 'Crear PIN'}
        footer={<><button className="btn-outline" onClick={() => setPinModal(false)}>Cancelar</button><button className="btn-primary" disabled={!/^\d{4}$/.test(newPin)} onClick={async () => { const salt = newSalt(); update({ pinHash: await hashPin(newPin, salt), pinSalt: salt }); session.unlock(); setPinModal(false); setToast('PIN guardado') }}>Guardar</button></>}>
        <Field label="Nuevo PIN (4 dígitos)"><input className="input text-center text-2xl tracking-[.5em]" type="password" inputMode="numeric" maxLength={4} autoFocus value={newPin} onChange={e => setNewPin(e.target.value.replace(/\D/g, ''))} /></Field>
      </Modal>
      <Confirm open={!!pending} onClose={() => setPending(null)} confirmLabel="Reemplazar" onConfirm={() => { replace({ ...pending!, sync: db.sync }); setToast('Respaldo importado') }} title="Importar respaldo"
        message={pending ? `Se reemplazarán TODOS los datos actuales por los del respaldo (${pending.products.length} productos, ${pending.customers.length} clientes, ${pending.sales.length} ventas). Si querés conservar lo actual, exportá un respaldo antes.` : ''} />
      <Confirm open={wipe} onClose={() => setWipe(false)} confirmLabel="Borrar todo" onConfirm={() => { const e = emptyDB(); const keep = { pinHash: settings.pinHash, pinSalt: settings.pinSalt, autoLockMinutes: settings.autoLockMinutes }; if (db.sync?.url) updateDb(d => ({ ...d, products: [], customers: [], movements: [], sales: [], payments: [], incomes: [], charges: [], restocks: [], settings: { ...e.settings, ...keep } })); else replace({ ...e, settings: { ...e.settings, ...keep } }); setName('Mi negocio'); setToast('Datos borrados') }} title="Borrar todos los datos"
        message={db.sync?.url ? "Estás conectado a Google Sheets: se eliminan productos, clientes, ventas, inventario e ingresos de este dispositivo Y de la hoja. No se puede deshacer." : "Se eliminan productos, clientes, ventas, inventario e ingresos de este dispositivo. Usalo para empezar de cero sin los datos de ejemplo. No se puede deshacer."} />
      <Toast message={toast} onDone={() => setToast(null)} />
    </>
  )
}
