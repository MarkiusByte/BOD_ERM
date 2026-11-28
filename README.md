# Bodega ERP

Sistema de gestión web y responsive (PC y celular) para la bodega: ventas, productos y precios,
inventario (entradas/salidas), re-stock con fotos de facturas, clientes con cuenta corriente e ingresos.
Moneda: guaraníes (₲). Sincroniza opcionalmente con Google Sheets (ver [apps-script/GUIA.md](apps-script/GUIA.md)).

## Uso
```bash
npm install
npm run dev        # desarrollo en http://localhost:5173
npm run build      # versión para publicar en dist/ (Netlify, GitHub Pages, etc.)
npx vite build -c vite.single.config.ts   # un solo index.html autocontenido en dist-single/
```

## Estructura (modular)
```
src/
  core/                 Núcleo compartido, sin lógica de negocio
    domain.ts           Tipos de datos (Producto, Cliente, Venta…)
    db.ts               Base vacía, validación y migraciones
    changes.ts          Marca cambios (updatedAt / borrados) y combina datos remotos
    files.ts            Fotos en IndexedDB + carga remota desde Drive
    store.tsx           Estado global: db + update(mutación)
    storage/            Adaptadores de almacenamiento (hoy localStorage)
    registry.ts         Contrato de un módulo (rutas + menú)
    format.ts period.ts seed.ts
  components/ui.tsx     Componentes visuales reutilizables
  app/Layout.tsx        Menú lateral (PC) y barra inferior (celular), generados del registro
  modules/
    index.ts            Lista de módulos activos
    <modulo>/
      index.ts          Definición del módulo (rutas, ícono, orden en el menú)
      api.ts            Lo único que otros módulos pueden importar (hooks y componentes públicos)
      actions.ts        Mutaciones puras (db) => db
      selectors.ts      Cálculos derivados (stock, saldos, ingresos)
      pages/ components/
```
Módulos: dashboard, sales, products, inventory, restock, customers, income, settings, auth (PIN), sync (Google Sheets).

```
apps-script/
  Code.gs     Script que se pega en la hoja de Google (API + hojas + Drive)
  GUIA.md     Pasos para conectarlo
  test/       Prueba de Code.gs con una simulación de Apps Script (npm run test:gas)
```

### Agregar un módulo (ej. proveedores)
1. Crear `src/modules/suppliers/` con `index.ts`, `api.ts`, `actions.ts`, `pages/`.
2. Si guarda datos nuevos, sumar el tipo en `core/domain.ts` y el campo en `emptyDB()` de `core/db.ts`.
3. Agregarlo a la lista de `src/modules/index.ts`. El menú y las rutas aparecen solos.

### Sincronización
Cada cambio que hace un módulo con `update()` queda marcado automáticamente (`core/changes.ts`).
El módulo `sync` envía esos cambios a Google Sheets y trae lo modificado allá; gana la versión más reciente.
Para cambiar de backend, se reemplaza `modules/sync/client.ts` (o `core/storage`) sin tocar las pantallas.

### Reglas del negocio
- El stock nunca queda negativo: ventas, salidas, borrado de entradas y de re-stocks se bloquean si lo dejarían negativo.
- Saldo del cliente = ventas a cuenta + deudas cargadas − pagos.

## Limitaciones actuales
- Sin Google Sheets conectado, los datos viven solo en el navegador de cada dispositivo.
- Borrar los datos de navegación del sitio borra la información no respaldada.
- El PIN protege el acceso a la pantalla, no cifra los datos.
