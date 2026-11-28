import { useEffect, useState } from 'react'
import { Camera, ImagePlus, X, FileText, Loader2, ImageOff } from 'lucide-react'
import type { Attachment } from '@/core/domain'
import { compressImage, loadAttachment, localFiles } from '@/core/files'
import { uid } from '@/core/format'

/** Carga el archivo de un adjunto y devuelve una URL para mostrarlo */
export function useAttachmentUrl(att: Attachment | null) {
  const [state, setState] = useState<{ url: string | null; loading: boolean; missing: boolean }>({ url: null, loading: !!att, missing: false })
  useEffect(() => {
    if (!att) return
    let url: string | null = null, alive = true
    setState({ url: null, loading: true, missing: false })
    loadAttachment(att).then(b => {
      if (!alive) return
      if (b) { url = URL.createObjectURL(b); setState({ url, loading: false, missing: false }) } else setState({ url: null, loading: false, missing: true })
    }).catch(() => alive && setState({ url: null, loading: false, missing: true }))
    return () => { alive = false; if (url) URL.revokeObjectURL(url) }
  }, [att?.id, att?.driveId]) // eslint-disable-line react-hooks/exhaustive-deps
  return state
}

export function AttachmentThumb({ att, onClick, onRemove, size = 'h-20 w-20' }: { att: Attachment; onClick?: () => void; onRemove?: () => void; size?: string }) {
  const { url, loading, missing } = useAttachmentUrl(att)
  const isImg = att.mime.startsWith('image/')
  return (
    <div className={`relative shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-700 dark:bg-slate-800 ${size}`}>
      <button type="button" onClick={onClick} className="flex h-full w-full items-center justify-center" title={att.name}>
        {loading ? <Loader2 size={18} className="animate-spin text-slate-400" /> : missing ? <ImageOff size={18} className="text-slate-400" /> : isImg && url ? <img src={url} alt={att.name} className="h-full w-full object-cover" /> : <FileText size={22} className="text-slate-500" />}
      </button>
      {onRemove && <button type="button" onClick={onRemove} className="absolute right-1 top-1 rounded-full bg-slate-900/70 p-0.5 text-white" aria-label="Quitar"><X size={14} /></button>}
    </div>
  )
}

export function AttachmentViewer({ att, onClose }: { att: Attachment | null; onClose: () => void }) {
  const { url, loading, missing } = useAttachmentUrl(att)
  if (!att) return null
  return (
    <div className="fixed inset-0 z-[70] flex flex-col bg-black/90" onClick={onClose}>
      <div className="flex items-center justify-between p-3 text-sm text-white/80"><span className="truncate">{att.name}</span><button className="rounded-full p-2 hover:bg-white/10" aria-label="Cerrar"><X size={22} /></button></div>
      <div className="flex flex-1 items-center justify-center overflow-auto p-3" onClick={e => e.stopPropagation()}>
        {loading ? <Loader2 className="animate-spin text-white" /> : missing ? <p className="text-white/70">La imagen no está en este dispositivo{att.driveId ? ' y no se pudo traer de Drive. Revisá la conexión.' : ' y todavía no se subió a Drive.'}</p>
          : att.mime.startsWith('image/') ? <img src={url!} alt={att.name} className="max-h-full max-w-full object-contain" />
          : <a href={url!} target="_blank" rel="noreferrer" className="btn-primary">Abrir {att.name}</a>}
      </div>
      {att.driveUrl && <a href={att.driveUrl} target="_blank" rel="noreferrer" className="p-3 text-center text-sm text-white/70 underline" onClick={e => e.stopPropagation()}>Ver en Google Drive</a>}
    </div>
  )
}

/** Botones para sacar foto o elegir archivos. Guarda en el dispositivo y devuelve los adjuntos. */
export function AttachmentPicker({ onAdd }: { onAdd: (a: Attachment[]) => void }) {
  const [busy, setBusy] = useState(false)
  async function handle(files: FileList | null) {
    if (!files?.length) return
    setBusy(true)
    const out: Attachment[] = []
    for (const f of Array.from(files)) {
      const blob = await compressImage(f)
      const att: Attachment = { id: uid(), name: f.name.replace(/\.(heic|png|webp)$/i, '.jpg') || 'factura.jpg', mime: blob.type || f.type, size: blob.size }
      try { await localFiles.put(att.id, blob); out.push(att) } catch { /* sin espacio */ }
    }
    setBusy(false); onAdd(out)
  }
  return (
    <div className="flex flex-wrap gap-2">
      <label className="btn-outline cursor-pointer">{busy ? <Loader2 size={16} className="animate-spin" /> : <Camera size={16} />} Sacar foto<input type="file" accept="image/*" capture="environment" className="hidden" onChange={e => { handle(e.target.files); e.target.value = '' }} /></label>
      <label className="btn-outline cursor-pointer"><ImagePlus size={16} /> Elegir archivo<input type="file" accept="image/*,application/pdf" multiple className="hidden" onChange={e => { handle(e.target.files); e.target.value = '' }} /></label>
    </div>
  )
}
