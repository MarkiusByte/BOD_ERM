import { useEffect, useState } from 'react'
import { Copy, QrCode } from 'lucide-react'
import QRCode from 'qrcode'
import { Modal } from '@/components/ui'
import { encodeSetup } from '../setupLink'

/** Muestra un QR y un link para conectar otro dispositivo sin tipear el link y la clave */
export default function ShareSetup({ url, token }: { url: string; token: string }) {
  const [open, setOpen] = useState(false)
  const [qr, setQr] = useState('')
  const [copied, setCopied] = useState(false)
  const link = `${location.origin}${location.pathname}#/ajustes?conectar=${encodeSetup(url, token)}`
  useEffect(() => { if (open) QRCode.toDataURL(link, { width: 280, margin: 1 }).then(setQr).catch(() => setQr('')) }, [open, link])
  return (
    <>
      <button className="btn-outline" onClick={() => setOpen(true)}><QrCode size={16} /> Conectar otro dispositivo</button>
      <Modal open={open} onClose={() => setOpen(false)} title="Conectar otro dispositivo">
        <div className="space-y-3 text-sm">
          <p>Escaneá este código con la cámara del celular. Se abre la app con el link y la clave ya cargados.</p>
          {qr && <img src={qr} alt="Código QR de conexión" className="mx-auto h-64 w-64 rounded-xl bg-white p-2" />}
          <p className="text-slate-500">O copiá este link y abrilo en el otro dispositivo (por ejemplo, mandátelo a vos mismo por WhatsApp):</p>
          <div className="flex gap-2">
            <input readOnly className="input font-mono text-xs" value={link} onFocus={e => e.target.select()} />
            <button className="btn-primary" onClick={async () => { try { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 2000) } catch { /* */ } }}><Copy size={16} /> {copied ? 'Copiado' : 'Copiar'}</button>
          </div>
          <p className="text-xs text-rose-600">Este código incluye tu clave: no lo compartas con otras personas.</p>
        </div>
      </Modal>
    </>
  )
}
