# Conectar Bodega ERP con Google Sheets

Tiempo: unos 5 minutos. Se hace **una sola vez**, desde la PC.

## 1. Crear la hoja
1. Entrá a [sheets.new](https://sheets.new) con la cuenta de Google del negocio.
2. Ponele de nombre **Bodega ERP**. Dejala vacía.

## 2. Pegar el script
1. En la hoja: menú **Extensiones → Apps Script**. Se abre una pestaña nueva.
2. Borrá todo lo que aparece en el editor (`function myFunction() {...}`).
3. Abrí [Code.gs](https://github.com/MarkiusByte/BOD_ERM/blob/main/apps-script/Code.gs), tocá el botón **Copy raw file** (ícono de copiar, arriba a la derecha del código) y pegalo en el editor.
4. Tocá el ícono de **guardar** (💾). Si pide nombre de proyecto, poné *Bodega ERP*.

## 3. Publicarlo como aplicación web
1. Arriba a la derecha: **Implementar → Nueva implementación**.
2. En el engranaje ⚙ al lado de "Seleccionar tipo", elegí **Aplicación web**.
3. Completá:
   - **Ejecutar como:** Yo (tu correo)
   - **Quién tiene acceso:** Cualquier persona
4. Tocá **Implementar**.
5. Google pide permisos: **Autorizar acceso** → elegí tu cuenta.
   Va a aparecer *"Google no verificó esta app"*: es normal porque el script es tuyo. Tocá **Configuración avanzada → Ir a Bodega ERP (no seguro)** → **Permitir**.
   Los permisos son para leer/escribir **esta hoja** y guardar las fotos de facturas en **tu Drive**.
6. Cerrá la ventana con **Listo**.

## 4. Obtener el link y la clave
1. **Link:** en Apps Script, **Implementar → Administrar implementaciones**, y tocá **Copiar** debajo de **"URL de la aplicación web"**. Tiene que terminar en `/exec`.
   Usá siempre este link. El que muestre cualquier otro lado (por ejemplo el menú de la hoja) puede ser de una implementación vieja y no funcionar.
2. **Clave:** volvé a la hoja y **recargá la página** (F5). Aparece el menú **Bodega ERP** (al lado de "Ayuda") → **Configurar conexión con la app**. Se crean todas las hojas y se muestra la **Clave**.

## 5. Conectar la app
1. En la app (PC): **Ajustes → Sincronización con Google Sheets**.
2. Pegá el link y la clave → **Probar conexión** → **Conectar y subir mis datos**.
   Si todavía tenés los datos de ejemplo y no los querés en la hoja, primero borralos en *Ajustes → Almacenamiento → Borrar todos los datos*.
3. En el celular: mismos pasos, pero elegí **Usar solo los datos de la hoja**.

Listo: PC y celular quedan con los mismos datos.

---

## Las hojas
| Hoja | Qué tiene | ¿Se puede editar? |
|---|---|---|
| Productos | Productos, costos y **precios** | **Sí.** Cambiá precios o agregá filas nuevas; la app las toma en menos de un minuto |
| Inventario | Stock actual de cada producto, estado y valor | No, se recalcula sola |
| Clientes | Datos de contacto | Sí (nombre, teléfono, etc.) |
| Cuentas | Saldo de cada cliente | No, se recalcula sola |
| Ventas | Cada venta con su detalle | Mejor desde la app |
| Movimientos | Entradas y salidas de stock | Mejor desde la app |
| Pagos | Pagos de clientes | Mejor desde la app |
| Deudas cargadas | Deudas existentes cargadas a mano | Mejor desde la app |
| Otros ingresos | Ingresos que no son ventas | Mejor desde la app |
| Re-stock | Compras a proveedores con link a la foto de la factura | Mejor desde la app |

Las columnas **id** y **_sync** están ocultas: no las borres. Las columnas grises (*Producto*, *Cliente*, *Detalle*) se completan solas.

## Para tener en cuenta
- **No borres filas en la hoja**: para eliminar algo usá la app, así se borra en todos lados.
- **Seguridad:** quien tenga el link **y** la clave puede leer y cambiar tus datos. No los compartas. Si creés que alguien los tiene, usá *Bodega ERP → Generar una clave nueva* y cargala de nuevo en tus dispositivos.
- **Velocidad:** la app consulta la hoja cada 30 segundos y cada sincronización tarda 1 a 3 segundos. Va bien para un negocio con un usuario; con muchos miles de ventas se va a poner más lenta.
- **Sin internet** la app sigue funcionando y envía los cambios cuando vuelve la conexión.
- **Fotos de facturas:** se guardan en tu Drive, carpeta *Bodega ERP - Facturas*. Son privadas, solo vos las ves.
- Google limita los scripts gratuitos (por ejemplo, 6 minutos por ejecución). Con el uso normal de un negocio no se llega a esos límites.

## Si actualizo el script más adelante
Pegá el nuevo Code.gs, guardá y andá a **Implementar → Administrar implementaciones → ✏ Editar → Versión: Nueva versión → Implementar**. El link sigue siendo el mismo.
