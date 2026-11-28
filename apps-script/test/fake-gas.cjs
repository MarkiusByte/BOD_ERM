// Simulación mínima de Google Apps Script para probar Code.gs con Node
const crypto = require('crypto'); const fs = require('fs'); const vm = require('vm')
function makeSheet(name) {
  const sh = { name, data: [], maxRows: 1000, hidden: false }
  const lastRow = () => { for (let i = sh.data.length - 1; i >= 0; i--) if ((sh.data[i] || []).some(v => v !== '' && v !== undefined && v !== null)) return i + 1; return 0 }
  const lastCol = () => sh.data.reduce((a, r) => { let m = 0; (r || []).forEach((v, i) => { if (v !== '' && v != null) m = i + 1 }); return Math.max(a, m) }, 0)
  const chain = new Proxy({}, { get: (t, k) => () => chain })
  function range(r, c, nr = 1, nc = 1) {
    const rg = {
      getValues: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => { const v = (sh.data[r - 1 + i] || [])[c - 1 + j]; return v === undefined || v === null ? '' : v })),
      setValues: vals => { vals.forEach((row, i) => row.forEach((v, j) => { sh.data[r - 1 + i] = sh.data[r - 1 + i] || []; sh.data[r - 1 + i][c - 1 + j] = v })); return px },
      setValue: v => px.setValues([[v]]), getValue: () => rg.getValues()[0][0],
      clearContent: () => { for (let i = 0; i < nr; i++) for (let j = 0; j < nc; j++) if (sh.data[r - 1 + i]) sh.data[r - 1 + i][c - 1 + j] = ''; return px },
      getRow: () => r, getNumRows: () => nr, getSheet: () => api,
    }
    const px = new Proxy(rg, { get: (t, k) => k in t ? t[k] : () => px })
    return px
  }
  const api = { getName: () => name, getLastRow: lastRow, getLastColumn: lastCol, getRange: range, getMaxRows: () => sh.maxRows,
    insertRowsAfter: (a, n) => { sh.maxRows += n }, clear: () => { sh.data = [] }, setFrozenRows: () => {}, hideColumns: () => {}, hideSheet: () => { sh.hidden = true }, autoResizeColumns: () => {}, _sh: sh }
  return api
}
function createEnv() {
  const sheets = [makeSheet('Hoja 1')]
  const props = {}
  const drive = {}
  const ss = { getSheetByName: n => sheets.find(s => s.getName() === n) || null, insertSheet: n => { const s = makeSheet(n); sheets.push(s); return s },
    getSheets: () => sheets, deleteSheet: s => sheets.splice(sheets.indexOf(s), 1), getName: () => 'Bodega ERP', toast: () => {} }
  const ctx = {
    console, JSON, Date, Math, String, Number, Object, Array, isNaN,
    SpreadsheetApp: { getActive: () => ss, getUi: () => ({ createMenu: () => ({ addItem() { return this }, addToUi() {} }), showModalDialog() {} }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] ?? null, setProperty: (k, v) => { props[k] = v } }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }) },
    Utilities: { getUuid: () => crypto.randomUUID(), base64Decode: s => Buffer.from(s, 'base64'), base64Encode: b => Buffer.from(b).toString('base64'),
      newBlob: (bytes, mime, name) => ({ bytes, mime, name }), formatDate: d => d.toISOString() },
    Session: { getScriptTimeZone: () => 'America/Asuncion' },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: s => ({ setMimeType: () => ({ body: s }) }) },
    ScriptApp: { getService: () => ({ getUrl: () => 'https://script.google.com/macros/s/TEST/exec' }) },
    HtmlService: { createHtmlOutput: () => ({ setWidth() { return this }, setHeight() { return this } }) },
    DriveApp: {
      createFolder: () => ({ getId: () => 'folder1', createFile: blob => { const id = 'f' + Object.keys(drive).length; drive[id] = blob; return { getId: () => id, getUrl: () => 'https://drive.google.com/file/d/' + id } } }),
      getFolderById: () => ctx.DriveApp.createFolder(),
      getFileById: id => ({ getBlob: () => ({ getContentType: () => drive[id].mime, getBytes: () => drive[id].bytes }) }),
    },
  }
  vm.createContext(ctx)
  vm.runInContext(fs.readFileSync(__dirname + '/../Code.gs', 'utf8'), ctx)
  const post = body => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(body) } }).body)
  return { ctx, ss, sheets, props, post }
}
module.exports = { createEnv }
