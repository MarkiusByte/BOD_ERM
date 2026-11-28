/**
 * Bodega ERP · Sincronización con Google Sheets
 * ------------------------------------------------------------
 * Pegá este archivo completo en Extensiones → Apps Script de tu hoja
 * y seguí la guía (apps-script/GUIA.md). No hace falta modificar nada.
 *
 * - Cada tipo de dato vive en su propia hoja (Productos, Clientes, Ventas…).
 * - "Inventario" y "Cuentas" son resúmenes que se recalculan solos: no los edites.
 * - En "Productos" podés editar precios, costos, nombres o agregar filas nuevas:
 *   la app toma los cambios en la próxima sincronización.
 * - Las fotos de facturas se guardan en tu Google Drive, carpeta "Bodega ERP - Facturas".
 */

var VERSION = 1;
var FOLDER_NAME = 'Bodega ERP - Facturas';

/* ---------- Esquema de hojas ---------- */
// type: s = texto, n = número, b = sí/no, d = fecha, j = JSON, iso = texto de fecha exacta
// derived: columnas de ayuda calculadas (no se leen de vuelta)
var SCHEMA = {
  products: { sheet: 'Productos', cols: [
    ['id', 'id', 's'], ['code', 'Código', 's'], ['name', 'Nombre', 's'], ['category', 'Categoría', 's'], ['unit', 'Unidad', 's'],
    ['cost', 'Costo', 'n'], ['price', 'Precio', 'n'], ['minStock', 'Stock mínimo', 'n'], ['active', 'Activo', 'b'],
    ['createdAt', 'Creado', 'd'], ['updatedAt', 'Actualizado', 'iso']] },
  customers: { sheet: 'Clientes', cols: [
    ['id', 'id', 's'], ['name', 'Nombre', 's'], ['doc', 'CI / RUC', 's'], ['phone', 'Teléfono', 's'], ['address', 'Dirección', 's'],
    ['notes', 'Notas', 's'], ['createdAt', 'Creado', 'd'], ['updatedAt', 'Actualizado', 'iso']] },
  movements: { sheet: 'Movimientos', cols: [
    ['id', 'id', 's'], ['date', 'Fecha', 'd'], ['productId', 'Producto ID', 's'], ['_product', 'Producto', 's', 'derived'], ['type', 'Tipo', 's'],
    ['qty', 'Cantidad', 'n'], ['unitCost', 'Costo unitario', 'n'], ['reason', 'Motivo', 's'], ['saleId', 'Venta ID', 's'], ['restockId', 'Re-stock ID', 's'],
    ['updatedAt', 'Actualizado', 'iso']] },
  sales: { sheet: 'Ventas', cols: [
    ['id', 'id', 's'], ['number', 'N°', 'n'], ['date', 'Fecha', 'd'], ['customerId', 'Cliente ID', 's'], ['_customer', 'Cliente', 's', 'derived'],
    ['_detail', 'Detalle', 's', 'derived'], ['items', 'Ítems (no editar)', 'j'], ['discount', 'Descuento', 'n'], ['total', 'Total', 'n'],
    ['method', 'Forma de pago', 's'], ['note', 'Nota', 's'], ['voided', 'Anulada', 'b'], ['updatedAt', 'Actualizado', 'iso']] },
  payments: { sheet: 'Pagos', cols: [
    ['id', 'id', 's'], ['date', 'Fecha', 'd'], ['customerId', 'Cliente ID', 's'], ['_customer', 'Cliente', 's', 'derived'], ['amount', 'Monto', 'n'],
    ['method', 'Forma de pago', 's'], ['note', 'Nota', 's'], ['updatedAt', 'Actualizado', 'iso']] },
  charges: { sheet: 'Deudas cargadas', cols: [
    ['id', 'id', 's'], ['date', 'Fecha', 'd'], ['customerId', 'Cliente ID', 's'], ['_customer', 'Cliente', 's', 'derived'], ['amount', 'Monto', 'n'],
    ['concept', 'Concepto', 's'], ['updatedAt', 'Actualizado', 'iso']] },
  incomes: { sheet: 'Otros ingresos', cols: [
    ['id', 'id', 's'], ['date', 'Fecha', 'd'], ['concept', 'Concepto', 's'], ['amount', 'Monto', 'n'], ['method', 'Forma de pago', 's'],
    ['updatedAt', 'Actualizado', 'iso']] },
  restocks: { sheet: 'Re-stock', cols: [
    ['id', 'id', 's'], ['date', 'Fecha', 'd'], ['supplier', 'Proveedor', 's'], ['invoiceNumber', 'N° factura', 's'], ['_detail', 'Detalle', 's', 'derived'],
    ['items', 'Ítems (no editar)', 'j'], ['total', 'Total', 'n'], ['note', 'Nota', 's'], ['_links', 'Fotos de factura', 's', 'derived'],
    ['attachments', 'Adjuntos (no editar)', 'j'], ['updatedAt', 'Actualizado', 'iso']] },
};
var COLLECTIONS = Object.keys(SCHEMA);
var SYNC_COL = '_sync';
var DELETIONS_SHEET = '_Eliminados';
var REPORT_INVENTORY = 'Inventario';
var REPORT_ACCOUNTS = 'Cuentas';
var DATE_FMT = 'dd/MM/yyyy HH:mm';

/* ---------- Menú en la hoja ---------- */
function onOpen() {
  SpreadsheetApp.getUi().createMenu('Bodega ERP')
    .addItem('Configurar conexión con la app', 'setupConnection')
    .addItem('Actualizar resúmenes (Inventario y Cuentas)', 'rebuildReportsMenu')
    .addItem('Generar una clave nueva', 'regenerateToken')
    .addToUi();
}

function setupConnection() {
  ensureSheets_();
  var props = PropertiesService.getScriptProperties();
  var token = props.getProperty('TOKEN');
  if (!token) { token = newToken_(); props.setProperty('TOKEN', token); }
  getFolder_();
  showConnection_(token);
}

function regenerateToken() {
  var token = newToken_();
  PropertiesService.getScriptProperties().setProperty('TOKEN', token);
  showConnection_(token);
}

function rebuildReportsMenu() { rebuildReports_(readAll_()); SpreadsheetApp.getActive().toast('Resúmenes actualizados'); }

// Nota: Apps Script no puede informar de forma confiable el link de la aplicación web desde acá
// (a veces devuelve uno de prueba o de una implementación vieja), así que solo se muestra la clave.
function showConnection_(token) {
  var html = HtmlService.createHtmlOutput(
    '<div style="font-family:Arial,sans-serif;font-size:13px">' +
    '<p><b>Clave</b> (copiala en la app: Ajustes → Sincronización)<br><input readonly style="width:100%;font-size:16px" onclick="this.select()" value="' + token + '"></p>' +
    '<p><b>Link:</b> copialo desde <b>Implementar → Administrar implementaciones</b>, botón <b>Copiar</b> debajo de "URL de la aplicación web". Debe terminar en /exec.</p>' +
    '<p style="color:#a00">No compartas la clave: con el link y la clave se pueden leer y modificar los datos de tu negocio.</p></div>'
  ).setWidth(460).setHeight(260);
  SpreadsheetApp.getUi().showModalDialog(html, 'Conexión Bodega ERP');
}

function newToken_() { return Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '').slice(0, 8); }

/* ---------- Edición manual en la hoja ---------- */
// Marca la fila como modificada para que la app la tome en la próxima sincronización.
function onEdit(e) {
  try {
    var sh = e.range.getSheet();
    var key = collectionOfSheet_(sh.getName());
    if (!key || e.range.getRow() < 2) return;
    var cols = SCHEMA[key].cols;
    var header = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
    var idCol = header.indexOf('id') + 1, updCol = header.indexOf('Actualizado') + 1, syncCol = header.indexOf(SYNC_COL) + 1;
    if (!idCol || !updCol || !syncCol) return;
    var now = new Date().toISOString();
    for (var r = e.range.getRow(); r < e.range.getRow() + e.range.getNumRows(); r++) {
      var rowVals = sh.getRange(r, 1, 1, cols.length).getValues()[0];
      if (rowVals.join('') === '') continue;
      if (!sh.getRange(r, idCol).getValue()) sh.getRange(r, idCol).setValue(Utilities.getUuid());
      sh.getRange(r, updCol).setNumberFormat('@').setValue(now);
      sh.getRange(r, syncCol).setNumberFormat('@').setValue(now);
    }
  } catch (err) { /* nunca romper la edición */ }
}

/* ---------- API para la app ---------- */
function doGet() { return json_({ ok: true, app: 'bodega-erp', version: VERSION }); }

function doPost(e) {
  var body;
  try { body = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, error: 'Pedido inválido' }); }
  var token = PropertiesService.getScriptProperties().getProperty('TOKEN');
  if (!token) return json_({ ok: false, error: 'Falta configurar: en la hoja abrí el menú Bodega ERP → Configurar conexión con la app' });
  if (body.token !== token) return json_({ ok: false, error: 'Clave incorrecta' });
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(25000)) return json_({ ok: false, error: 'La hoja está ocupada, se reintentará' });
  try {
    switch (body.action) {
      case 'ping': return json_(ping_());
      case 'sync': return json_(sync_(body));
      case 'upload': return json_(upload_(body));
      case 'file': return json_(file_(body));
      default: return json_({ ok: false, error: 'Acción desconocida' });
    }
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message || err) });
  } finally { lock.releaseLock(); }
}

function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function ping_() {
  ensureSheets_();
  var counts = {};
  COLLECTIONS.forEach(function (c) { counts[c] = Math.max(0, sheetFor_(c).getLastRow() - 1); });
  return { ok: true, version: VERSION, serverTime: new Date().toISOString(), counts: counts, spreadsheet: SpreadsheetApp.getActive().getName() };
}

/**
 * body: { since?: ISO, records: { products: [...], ... }, deletions: [{collection,id,at}] }
 * Guarda lo que llega si es más nuevo y devuelve todo lo que cambió desde `since`.
 */
function sync_(body) {
  ensureSheets_();
  var now = new Date().toISOString();
  var since = body.since || '';
  var incoming = body.records || {};
  var dels = body.deletions || [];
  var data = readAll_();
  var touched = false;

  COLLECTIONS.forEach(function (c) {
    var t = data[c];
    var recs = incoming[c] || [];
    recs.forEach(function (rec) {
      if (!rec || !rec.id) return;
      var i = t.index[rec.id];
      if (i === undefined) { t.rows.push(objToRow_(c, rec, now)); t.index[rec.id] = t.rows.length - 1; t.dirty = true; }
      else if (String(rec.updatedAt || '') > String(t.objs[i].updatedAt || '')) { t.rows[i] = objToRow_(c, rec, now); t.dirty = true; }
      else return;
      t.objs[t.index[rec.id]] = rec;
    });
    // filas cargadas a mano sin id
    t.rows.forEach(function (row, i) {
      if (!row[0] && row.join('') !== '') {
        var id = Utilities.getUuid(); row[0] = id; t.index[id] = i;
        row[t.updIdx] = now; row[t.syncIdx] = now; t.objs[i] = rowToObj_(c, row); t.dirty = true;
      }
    });
  });

  // borrados
  var delSheet = sheetByName_(DELETIONS_SHEET);
  var delRows = [];
  dels.forEach(function (d) {
    var t = data[d.collection]; if (!t) return;
    var i = t.index[d.id];
    if (i !== undefined && String(t.objs[i].updatedAt || '') <= String(d.at)) { t.rows[i] = null; t.dirty = true; }
    delRows.push([d.collection, d.id, d.at, now]);
  });
  if (delRows.length) { appendRows_(delSheet, delRows); touched = true; }

  COLLECTIONS.forEach(function (c) {
    var t = data[c];
    if (!t.dirty) return;
    touched = true;
    t.rows = t.rows.filter(function (r) { return r !== null; });
    t.objs = t.rows.map(function (r) { return rowToObj_(c, r); });
    t.index = {}; t.objs.forEach(function (o, i) { t.index[o.id] = i; });
    fillDerived_(c, t.rows, data);
    writeTable_(c, t.rows);
  });
  if (touched || !since) rebuildReports_(data);

  // respuesta: lo que cambió desde `since`
  var out = {};
  COLLECTIONS.forEach(function (c) {
    var t = data[c];
    var list = [];
    t.rows.forEach(function (row, i) { if (!since || String(row[t.syncIdx] || '') > since) list.push(t.objs[i]); });
    if (list.length) out[c] = list;
  });
  var outDels = [];
  var dv = delSheet.getLastRow() > 1 ? delSheet.getRange(2, 1, delSheet.getLastRow() - 1, 4).getValues() : [];
  dv.forEach(function (r) { if (since && String(r[3]) > since) outDels.push({ collection: r[0], id: r[1], at: String(r[2]) }); });

  return { ok: true, serverTime: now, records: out, deletions: outDels };
}

/* ---------- Archivos en Drive ---------- */
function getFolder_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('FOLDER_ID');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) { /* se borró */ } }
  var f = DriveApp.createFolder(FOLDER_NAME);
  props.setProperty('FOLDER_ID', f.getId());
  return f;
}
function upload_(body) {
  var blob = Utilities.newBlob(Utilities.base64Decode(body.data), body.mime || 'application/octet-stream', body.name || 'factura.jpg');
  var file = getFolder_().createFile(blob);
  return { ok: true, driveId: file.getId(), url: file.getUrl() };
}
function file_(body) {
  var f = DriveApp.getFileById(body.driveId);
  var b = f.getBlob();
  return { ok: true, mime: b.getContentType(), data: Utilities.base64Encode(b.getBytes()) };
}

/* ---------- Lectura / escritura de tablas ---------- */
function headerOf_(c) { return SCHEMA[c].cols.map(function (x) { return x[1]; }).concat([SYNC_COL]); }
function collectionOfSheet_(name) { for (var c in SCHEMA) if (SCHEMA[c].sheet === name) return c; return null; }
function sheetByName_(name) { var ss = SpreadsheetApp.getActive(); return ss.getSheetByName(name) || ss.insertSheet(name); }
function sheetFor_(c) { return sheetByName_(SCHEMA[c].sheet); }

function ensureSheets_() {
  var ss = SpreadsheetApp.getActive();
  COLLECTIONS.forEach(function (c) {
    var sh = sheetFor_(c);
    var header = headerOf_(c);
    var current = sh.getLastColumn() ? sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0] : [];
    if (current.join('|') !== header.join('|')) {
      if (sh.getLastRow() <= 1) {
        sh.getRange(1, 1, 1, header.length).setValues([header]);
      } else {
        // agrega columnas nuevas al final si el esquema creció
        header.forEach(function (h) { if (current.indexOf(h) < 0) { sh.getRange(1, sh.getLastColumn() + 1).setValue(h); } });
      }
      styleSheet_(sh, c);
    }
  });
  var del = sheetByName_(DELETIONS_SHEET);
  if (del.getLastRow() === 0) { del.getRange(1, 1, 1, 4).setValues([['Colección', 'id', 'Fecha', SYNC_COL]]); del.hideSheet(); }
  [REPORT_INVENTORY, REPORT_ACCOUNTS].forEach(function (n) { sheetByName_(n); });
  var first = ss.getSheets()[0];
  if (first.getName() === 'Hoja 1' || first.getName() === 'Sheet1') { if (first.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(first); }
}

function styleSheet_(sh, c) {
  var cols = SCHEMA[c].cols;
  var n = cols.length + 1;
  sh.setFrozenRows(1);
  sh.getRange(1, 1, 1, n).setFontWeight('bold').setBackground('#1c5ef5').setFontColor('#ffffff');
  cols.forEach(function (col, i) {
    if (col[3] === 'derived') sh.getRange(1, i + 1).setBackground('#64748b').setNote('Columna de ayuda: se completa sola');
    if (col[2] === 'iso' || col[2] === 'j' || col[2] === 's') sh.getRange(2, i + 1, sh.getMaxRows() - 1, 1).setNumberFormat('@');
    if (col[2] === 'n') sh.getRange(2, i + 1, sh.getMaxRows() - 1, 1).setNumberFormat('#,##0');
    if (col[2] === 'd') sh.getRange(2, i + 1, sh.getMaxRows() - 1, 1).setNumberFormat(DATE_FMT);
  });
  sh.getRange(2, n, sh.getMaxRows() - 1, 1).setNumberFormat('@');
  sh.hideColumns(1); // id
  sh.hideColumns(n); // _sync
}

function readAll_() {
  var data = {};
  COLLECTIONS.forEach(function (c) {
    var sh = sheetFor_(c);
    var width = headerOf_(c).length;
    var rows = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, width).getValues() : [];
    rows = rows.filter(function (r) { return r.join('') !== ''; });
    var objs = rows.map(function (r) { return rowToObj_(c, r); });
    var index = {}; objs.forEach(function (o, i) { if (o.id) index[o.id] = i; });
    var cols = SCHEMA[c].cols;
    var updIdx = cols.map(function (x) { return x[0]; }).indexOf('updatedAt');
    data[c] = { rows: rows, objs: objs, index: index, dirty: false, updIdx: updIdx, syncIdx: cols.length };
  });
  return data;
}

function writeTable_(c, rows) {
  var sh = sheetFor_(c);
  var width = headerOf_(c).length;
  var last = sh.getLastRow();
  if (last > 1) sh.getRange(2, 1, last - 1, width).clearContent();
  if (rows.length) {
    if (sh.getMaxRows() < rows.length + 1) sh.insertRowsAfter(sh.getMaxRows(), rows.length + 1 - sh.getMaxRows());
    sh.getRange(2, 1, rows.length, width).setValues(rows);
  }
}
function appendRows_(sh, rows) { sh.getRange(sh.getLastRow() + 1, 1, rows.length, rows[0].length).setValues(rows); }

function objToRow_(c, o, syncTime) {
  var row = SCHEMA[c].cols.map(function (col) {
    var v = o[col[0]];
    if (col[3] === 'derived') return '';
    if (v === undefined || v === null) return '';
    switch (col[2]) {
      case 'n': return Number(v) || 0;
      case 'b': return !!v;
      case 'd': var dt = new Date(v); return isNaN(dt.getTime()) ? '' : dt;
      case 'j': return JSON.stringify(v);
      default: return String(v);
    }
  });
  row.push(syncTime);
  return row;
}

function rowToObj_(c, row) {
  var o = {};
  SCHEMA[c].cols.forEach(function (col, i) {
    if (col[3] === 'derived') return;
    var v = row[i];
    if (v === '' || v === null || v === undefined) {
      if (col[2] === 'b') o[col[0]] = col[0] === 'active';  // "Activo" vacío = sí
      else if (col[2] === 'n') o[col[0]] = col[0] === 'unitCost' ? undefined : 0;
      else if (col[2] === 'j') o[col[0]] = [];
      else if (col[0] === 'saleId' || col[0] === 'restockId' || col[0] === 'customerId') o[col[0]] = undefined;
      else o[col[0]] = '';
      if (o[col[0]] === undefined) delete o[col[0]];
      return;
    }
    switch (col[2]) {
      case 'n': o[col[0]] = typeof v === 'number' ? v : Number(String(v).replace(/[^\d,.-]/g, '').replace(/\./g, '').replace(',', '.')) || 0; break;
      case 'b': o[col[0]] = v === true || String(v).toLowerCase() === 'true' || String(v).toLowerCase() === 'sí' || String(v).toLowerCase() === 'si' || v === 1; break;
      case 'd': o[col[0]] = v instanceof Date ? v.toISOString() : (isNaN(new Date(v).getTime()) ? String(v) : new Date(v).toISOString()); break;
      case 'j': try { o[col[0]] = JSON.parse(v); } catch (e) { o[col[0]] = []; } break;
      default: o[col[0]] = String(v);
    }
  });
  if (c === 'products') { if (!o.unit) o.unit = 'unidad'; if (!o.createdAt) o.createdAt = o.updatedAt || new Date().toISOString(); }
  if (c === 'customers' && !o.createdAt) o.createdAt = o.updatedAt || new Date().toISOString();
  return o;
}

/* ---------- Columnas de ayuda y resúmenes ---------- */
function names_(data, c) { var m = {}; data[c].objs.forEach(function (o) { m[o.id] = o.name; }); return m; }

function fillDerived_(c, rows, data) {
  var cols = SCHEMA[c].cols.map(function (x) { return x[0]; });
  var products = names_(data, 'products'), customers = names_(data, 'customers');
  rows.forEach(function (row) {
    var o = rowToObj_(c, row);
    if (cols.indexOf('_product') >= 0) row[cols.indexOf('_product')] = products[o.productId] || '';
    if (cols.indexOf('_customer') >= 0) row[cols.indexOf('_customer')] = customers[o.customerId] || (c === 'sales' ? 'Consumidor final' : '');
    if (cols.indexOf('_detail') >= 0) row[cols.indexOf('_detail')] = (o.items || []).map(function (i) { return i.qty + ' x ' + i.name; }).join(', ');
    if (cols.indexOf('_links') >= 0) row[cols.indexOf('_links')] = (o.attachments || []).filter(function (a) { return a.driveUrl; }).map(function (a) { return a.driveUrl; }).join('\n');
  });
}

function rebuildReports_(data) {
  // Inventario
  var stock = {};
  data.movements.objs.forEach(function (m) { stock[m.productId] = (stock[m.productId] || 0) + (Number(m.qty) || 0); });
  var inv = data.products.objs.slice().sort(function (a, b) { return String(a.name).localeCompare(String(b.name)); }).map(function (p) {
    var s = stock[p.id] || 0;
    var estado = !p.active ? 'Inactivo' : s <= 0 ? 'Sin stock' : s <= (p.minStock || 0) ? 'Stock bajo' : 'OK';
    return [p.code, p.name, p.category, p.unit, s, p.minStock || 0, estado, p.cost || 0, p.price || 0, Math.max(0, s) * (p.cost || 0), Math.max(0, s) * (p.price || 0)];
  });
  writeReport_(REPORT_INVENTORY, ['Código', 'Producto', 'Categoría', 'Unidad', 'Stock', 'Mínimo', 'Estado', 'Costo', 'Precio', 'Valor al costo', 'Valor de venta'], inv, [5, 6, 8, 9, 10, 11]);

  // Cuentas de clientes
  var bal = {}, lastSale = {}, lastPay = {};
  data.sales.objs.forEach(function (s) {
    if (s.voided || !s.customerId) return;
    if (!lastSale[s.customerId] || s.date > lastSale[s.customerId]) lastSale[s.customerId] = s.date;
    if (s.method === 'credito') bal[s.customerId] = (bal[s.customerId] || 0) + (Number(s.total) || 0);
  });
  data.charges.objs.forEach(function (x) { bal[x.customerId] = (bal[x.customerId] || 0) + (Number(x.amount) || 0); });
  data.payments.objs.forEach(function (p) {
    bal[p.customerId] = (bal[p.customerId] || 0) - (Number(p.amount) || 0);
    if (!lastPay[p.customerId] || p.date > lastPay[p.customerId]) lastPay[p.customerId] = p.date;
  });
  var acc = data.customers.objs.map(function (c) {
    var b = bal[c.id] || 0;
    return [c.name, c.doc, c.phone, b, b > 0 ? 'Debe' : b < 0 ? 'A favor' : 'Al día', lastSale[c.id] ? new Date(lastSale[c.id]) : '', lastPay[c.id] ? new Date(lastPay[c.id]) : ''];
  }).sort(function (a, b) { return b[3] - a[3]; });
  writeReport_(REPORT_ACCOUNTS, ['Cliente', 'CI / RUC', 'Teléfono', 'Saldo', 'Estado', 'Última compra', 'Último pago'], acc, [4], [6, 7]);
}

function writeReport_(name, header, rows, moneyCols, dateCols) {
  var sh = sheetByName_(name);
  sh.clear();
  var stamp = 'Resumen automático · no editar · actualizado ' + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), DATE_FMT);
  sh.getRange(1, 1).setValue(stamp).setFontColor('#64748b').setFontStyle('italic');
  sh.getRange(2, 1, 1, header.length).setValues([header]).setFontWeight('bold').setBackground('#0f766e').setFontColor('#ffffff');
  if (rows.length) sh.getRange(3, 1, rows.length, header.length).setValues(rows);
  sh.setFrozenRows(2);
  var n = Math.max(rows.length, 1);
  (moneyCols || []).forEach(function (c) { sh.getRange(3, c, n, 1).setNumberFormat('#,##0'); });
  (dateCols || []).forEach(function (c) { sh.getRange(3, c, n, 1).setNumberFormat('dd/MM/yyyy'); });
  sh.autoResizeColumns(1, header.length);
}
