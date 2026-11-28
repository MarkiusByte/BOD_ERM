# Bodega ERP

Sistema de gestión web y responsive (PC y celular) para la bodega: ventas, productos y precios,
inventario (entradas/salidas), clientes con cuenta corriente e ingresos. Moneda: guaraníes (₲).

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
Módulos: dashboard, sales, products, inventory, customers, income, settings, auth (PIN).

### Agregar un módulo (ej. proveedores)
1. Crear `src/modules/suppliers/` con `index.ts`, `api.ts`, `actions.ts`, `pages/`.
2. Si guarda datos nuevos, sumar el tipo en `core/domain.ts` y el campo en `emptyDB()` de `core/db.ts`.
3. Agregarlo a la lista de `src/modules/index.ts`. El menú y las rutas aparecen solos.

### Pasar a un servidor
Implementar `StorageAdapter` (`core/storage/adapter.ts`) contra el backend elegido y pasarlo en `src/main.tsx`.
Las pantallas no cambian.

## Limitaciones actuales
- Los datos viven en el navegador de cada dispositivo. PC y celular no se sincronizan solos:
  usar Ajustes → Exportar / Importar respaldo.
- Borrar los datos de navegación del sitio borra la información no respaldada.
- El PIN protege el acceso a la pantalla, no cifra los datos.
