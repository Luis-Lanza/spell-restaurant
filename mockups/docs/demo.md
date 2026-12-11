# Guion de la demo

La demo son las siete pantallas del sistema funcionando sobre un mismo día de restaurante. No son capturas: lo que se toca cambia los datos de las demás pantallas.

## Antes de empezar

```bash
cd app
npm install
npm run dev
```

Abre `http://localhost:5173`. Para presentarla, un solo comando:

```bash
npm run present      # construye y sirve en http://localhost:4317
```

Es el build estático servido con `vite preview` en un puerto fijo, con fallback de SPA: `/mesas` y `/preparacion` abren directo siempre, y `/caja` y `/caja/cierre` también, si el modo caja ya está fijado en esa pestaña. Funciona sin internet. El día se guarda en el navegador: si cerrás y volvés a abrir, sigue donde estaba.

**Para empezar de cero**: botón **Reiniciar el día** del chrome de la demo (abajo a la derecha, fuera del artboard) → «Sí, reiniciar». O el camino largo: cierre del día → «Empezar un día nuevo». O borrar los datos del sitio en el navegador.

## Checklist 10 minutos antes

- **Arrancarla**: `cd app`, `npm install`, `npm run present`. Queda servida en `http://localhost:4317`.
- **Abrir la ventana ancha**: la demo es un producto de laptop. Por debajo de ~1200 px de ancho se ve chica, no se recompone.
- **Probarla una vez entera**: el recorrido completo de abajo, con el mouse y con las teclas. Mejor que falle ahora y no adelante de ella.
- **Dejar el día limpio**: abajo a la derecha, **Reiniciar el día** → «Sí, reiniciar». El camino largo es cerrar el día y tocar «Empezar un día nuevo».
- **Tener a mano `Escape`** (vuelve a la portada desde el mapa, la cocina y la caja) y, si no, el botón **‹ Portada** del chrome, que está en todas las pantallas.

## El recorrido, en orden

Son siete pasos, unos seis minutos. El orden es el del día, no el de las pantallas.

### 1 · Portada — «una sola laptop, dos trabajos»

Abrí `/`.

Mostrá la marca y decí: **el mismo aparato se usa para cocinar y para cobrar, pero no al mismo tiempo.**

- Tecla `1` o tocar **Cocina**: entra sin pedir nada, porque la cocina no maneja plata.
- Tecla `2` o tocar **Caja**: pide un PIN de cuatro dígitos.

**Preguntale:** ¿quién más va a poder abrir la caja además de vos?

### 2 · Mapa de mesas — «el salón de un vistazo»

Entrá a `/mesas`.

Ocho mesas: las libres se leen de lejos, las ocupadas muestran **monto, minutos y quién las atiende**, y la que ya pidió la cuenta se invierte. El sello `2 LISTOS` avisa que hay platos esperando salir.

- Tocar una mesa libre abre la cuenta.
- Tocar una mesa con platos listos sube **la hoja del pase**: tocás `Ya los llevé` y esos platos salen de la cocina.

**Preguntale:** cuando el cliente pide la cuenta, ¿te avisa el mozo o lo marcás vos?

### 3 · Toma de comanda — «tocar el plato, no un botón»

Desde el mapa, tocá **Mesa 3**.

- Tocar un plato **suma uno**. A partir de ahí la fila se vuelve `− 1 +`.
- Tocar de nuevo la fila abre la nota: escribí `sin cebolla` y apretá Enter. La nota cuelga de su línea con `↳`.
- El plato que está **agotado** no se puede pedir.

Al final: **Enviar a cocina**. Volvés al mapa y la mesa ya tiene el monto nuevo.

**Preguntale:** ¿qué hace hoy el mozo cuando se le termina un plato a mitad del servicio?

### 4 · Cocina — «el estado vive en cada plato»

Entrá a `/cocina`.

Tres columnas. **No las mueve nadie a mano**: la comanda está en Pendiente si ningún plato salió, en Preparando si salieron algunos, en Pase si salieron todos.

- Tildá **Saice** con el mouse: la comanda se va sola a Preparando.
- Teclas `1` y `2`: toman la primera y segunda comanda pendiente.
- Arrastrá una tarjeta al **Pase**: tildea todo de una.
- Los platos `ENTREGADO` están bloqueados: los marcó el mozo, no la cocina.

Arriba a la derecha está el botón para simular **sin conexión**: la pantalla sigue funcionando.

**Preguntale:** ¿cuántos minutos tiene que esperar un plato para que sea un problema?

### 5 · Cobro — «la mesa se libera de verdad»

Entrá a `/caja` (con el PIN si venís de la portada). Abrir `/caja` por URL directa, sin pasar por el PIN, devuelve a la portada: la caja no se abre sola.

- La izquierda tiene **todas las cuentas abiertas**, no solo las que pidieron la cuenta.
- Elegí **Mesa 6** y cobrá en efectivo: tocá `Justo` y después **Cobrar y liberar mesa**. La mesa desaparece de la lista y queda libre en el mapa.
- Probá **QR**: no deja cobrar hasta que marques *«el pago ya llegó a mi cuenta»*. La app no verifica nada: lo confirmás vos.
- Probá **Mixto**: si el efectivo y el QR no suman el total, el botón no se habilita.
- El enlace **Cerró sin pago (fiado)** pide el nombre y saca la cuenta **sin tocar la caja**.

**Preguntale:** ¿el QR te avisa solo cuando llega la plata, o lo mirás vos?

### 6 · Cierre del día — «la resta, y qué comprar mañana»

Desde el cobro, `Cierre del día →`.

Todo lo que cobraste en el paso anterior **ya está sumado acá**. Nadie escribió un número a mano.

- En **Efectivo contado** poné un número distinto del esperado y mirá el semáforo: `CUADRA`, `REVISÁ` hasta Bs 5, `DESCUADRE` más arriba.
- Con descuadre, el botón no cierra hasta escribir la nota. **El monto nunca bloquea: la nota sí.**
- Tocá **Contar insumos (4)**: cada insumo marcado pide lo que queda y calcula el consumo. Guardá y mirá cómo cambia el stock del panel.

**Preguntale:** ¿cuánta diferencia te parece tolerable antes de preocuparte? ¿qué insumos contás siempre?

### 7 · Preparación del día — «la carta también se edita acá»

Entrá a `/preparacion`.

- **+ Tanda** agrega porciones a un plato que se está por acabar.
- **+ Plato** abre el formulario: nombre, precio y sección. En el desplegable de sección, `+ Sección` crea una nueva sin salir del formulario.
- Un plato con ventas **no se borra**, se archiva con **Ya no se hace**: deja de ofrecerse pero sus ventas siguen contando en el cierre.
- En **Insumos**, la casilla de la derecha decide qué se cuenta al cierre.

**Preguntale:** ¿quién carga la carta y los precios: vos, o le dictás a alguien?

## Si algo sale mal

- **No responde un clic**: recargá la página. El día queda guardado.
- **Querés volver al estado inicial**: tocá **Reiniciar el día** en el chrome de la demo (abajo a la derecha) → «Sí, reiniciar». O cerrá el día y tocá «Empezar un día nuevo», o borrá los datos del sitio.
- **Todo aparece vacío**: probá en una ventana normal del navegador, no en incógnito (el incógnito no guarda entre recargas).

## Lo que la demo todavía no decide

Son las preguntas de arriba. La demo no las contesta: las deja planteadas para que ella decida.
