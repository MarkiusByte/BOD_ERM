// Servidor local que ejecuta Code.gs con la simulación, para probar la app de punta a punta
const http = require('http'); const { createEnv } = require('./fake-gas.cjs')
const env = createEnv(); env.ctx.setupConnection()
console.log('TOKEN=' + env.props.TOKEN)
http.createServer((req, res) => {
  let body = ''; req.on('data', c => body += c); req.on('end', () => {
    res.setHeader('Access-Control-Allow-Origin', '*'); res.setHeader('Content-Type', 'application/json')
    if (req.url.startsWith('/edit')) { // simula editar un precio en la hoja: /edit?row=2&col=7&value=9999
      const u = new URL(req.url, 'http://x'); const sh = env.ss.getSheetByName(u.searchParams.get('sheet') || 'Productos')
      const rg = sh.getRange(+u.searchParams.get('row'), +u.searchParams.get('col')); rg.setValue(isNaN(+u.searchParams.get('value')) ? u.searchParams.get('value') : +u.searchParams.get('value')); env.ctx.onEdit({ range: rg })
      return res.end('{"ok":true}')
    }
    if (req.url.startsWith('/dump')) { const n = new URL(req.url, 'http://x').searchParams.get('sheet'); return res.end(JSON.stringify(env.ss.getSheetByName(n)._sh.data)) }
    try { res.end(JSON.stringify(env.post(JSON.parse(body)))) } catch (e) { res.end(JSON.stringify({ ok: false, error: String(e) })) }
  })
}).listen(8787)
