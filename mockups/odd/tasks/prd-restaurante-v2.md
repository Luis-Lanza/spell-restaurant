# PRD v2 — Sistema de operación para restaurante tradicional (Tarija / Yacuiba)

Estado: decisiones cerradas, redacción del PRD v2 pendiente.
Alcance de esta ficha: escribir `docs/prd-v2.md`. Los bocetos de UI van después, en una ficha aparte.

## Specs

- **S1 — Tres roles, tres vistas.** "Dueña / Caja", "Mesero/a" y "Cocina / Despacho" con vistas separadas, porque "no carguen una sola pantalla con todo".
- **S2 — Aparatos.** Palabras del humano: "1 celular por mesero + 1 laptop/pc en el local." Consecuencia: la laptop es compartida en dos modos — Cocina y Caja; los celulares son de mesero.
- **S3 — Pagos.** Palabras del humano: "Efectivo, QR y pago mixto con montos". El mixto exige registrar el monto de cada parte en el momento del cobro.
- **S4 — Mesa sin pago.** Palabras del humano: "Botón \"cerró sin pago (fiado)\" con nombre". La deuda queda registrada y no suma a la caja.
- **S5 — Insumos al cierre.** Palabras del humano: "el duenio decide". La lista de insumos clave es configurable, con unidad, umbral mínimo y la marca "se cuenta al cierre".
- **S6 — Cierre de caja.** El cierre muestra "Total vendido, Efectivo vs. QR, Gastos del día, Porciones restantes/vendidas y Chequeo rápido de insumos clave (Stock inicial + Compras - Stock final)".
- **S7 — Porciones del día.** Se cargan porciones para "los platos que salen por tanda o se agotan rápido (ej. 25 chancho a la cruz, 18 picante mixto)", y quedan "sin límite los ítems de alta disponibilidad".
- **S8 — Disponibilidad en la comanda.** Con 0 el sistema "lo bloquea o pide confirmación especial"; con stock bajo "muestra una alerta visual suave".
- **S9 — Notas.** "Notas rápidas" del tipo "sin ají", "bien cocido", "poco maní", "para llevar", aplicadas a la línea del plato y visibles resaltadas en cocina.
- **S10 — Comanda.** Al "Enviar a cocina" se descuenta 1 porción del contador del día; los errores o merma se registran "como Merma/Ajuste con motivo".
- **S11 — Cocina.** Comandas "ordenadas por antigüedad (Pendiente → Preparando → Listo)", cada tarjeta con "Mesa, Hora, Platos y cantidades y Notas resaltadas", y cambio de estado en 1 toque.
- **S12 — Cobro y liberación.** Se registra el pago (Efectivo, QR o Mixto) y "La mesa pasa a Libre".
- **S13 — Gastos del día.** La plata que salió para una compra urgente se anota en Gastos del día "para no inflar la caja".
- **S14 — Autonomía sin balanza.** El control es por unidades, cajas, bolsas o arrobas; nunca se pide pesar gramos ("sin pesar gramos").
- **S15 — Contexto de uso.** Datos reales de Tarija/Yacuiba ("Mesa 4, Chancho a la cruz, Picante mixto, Sopa de maní, Fanta/Coca, Pago QR / Efectivo"), y la interfaz tiene que ser "clicable y apta para celular/tablet (botones grandes, textos legibles, sin menús diminutos)".

## Decisiones cerradas en el análisis

- **D1 — Efectivo esperado vs contado.** El cierre calcula Efectivo esperado = Cambio inicial + Cobros en efectivo − Gastos pagados desde la caja, pide el Efectivo contado y muestra la diferencia. Sin este número el cierre es un reporte, no un control.
- **D2 — Origen del gasto.** Todo gasto registra de dónde salió la plata (caja o bolsillo de la dueña) porque solo el primero baja el efectivo esperado.
- **D3 — Local-first.** La app funciona sin conexión y sincroniza después; el estado de conexión es visible y nunca bloquea la toma de comanda.
- **D4 — Aviso de plato listo al salón.** El "Listo" de cocina se refleja en el mapa de mesas del mesero ("Mesa 4 · 2 listos") y en la cuenta para llevar ("#L3 listo"). Hoy ese camino no existe en ninguna pantalla.
- **D5 — Anulación y merma.** Anular una línea devuelve la porción; la merma y el ajuste piden motivo. Anular, ajustar, cobrar y cerrar piden PIN de 4 dígitos, no login.
- **D6 — Estados completos.** Comanda: Pendiente → Preparando → Listo → Entregado, más Anulada. Mesa: Libre → Ocupada → Por cobrar → Libre, más Cerrada sin pago (fiado).
- **D7 — QR sin verificación automática.** El QR es QR Simple: la app pide confirmar a mano que el pago llegó y nunca simula una verificación inexistente.
- **D8 — Día operativo.** El día va de apertura a cierre, no por fecha de calendario; puede cruzar la medianoche.
- **D9 — Para llevar con numeración propia.** Cocina necesita saber a dónde va cada plato: #L1, #L2, no "mesa 0".
- **D10 — Concurrencia de meseros.** Varios celulares sobre las mismas mesas: la mesa muestra quién la atiende y el cambio de estado de otra persona se ve sin recargar.
- **D11 — PC compartida.** Cocina en pantalla completa con un solo botón por tarjeta y atajos de teclado; Caja protegida con PIN. La segunda pantalla es opcional, no requisito.
- **D12 — Fiados visibles.** Un nombre sin lista de deudas no sirve: el cierre tiene una lista mínima de fiados por cobrar.

## Tasks

| ID | Specs | Ruta | Estado |
| --- | --- | --- | --- |
| T1 | S1–S15, D1–D12 | `docs/prd-v2.md` | hecho — 372 líneas, 16 secciones |

## Log

- **L1 — Pedido original del humano (verbatim):**

> 1. Roles y vistas del sistema (para tus mockups)Para que los bocetos sean claros y no carguen una sola pantalla con todo:Dueña / Caja: Ve el mapa de mesas, el stock de platos/porciones del día, los insumos clave (compras/reposición + chequeo rápido al abrir/cerrar), el registro de gastos del día y el cierre de caja (efectivo vs. QR).Mesero/a: Ve el mapa de mesas, abre/suma pedidos en pocos toques (con notas rápidas y aviso de platos agotados/por agotarse) y manda a cobrar o libera mesa.Cocina / Despacho: Ve la cola de comandas entrantes por orden de llegada, con número de mesa, plato, cantidad y observaciones clave, cambiando su estado en 1 toque.
>
> 2. Flujos end-to-end (del inventario hasta el cierre)Flujo A: Preparación del día (Insumos clave + Platos del día)Se registra lo que entra de insumos clave (ej. bolsas/arrobas de papa, arrobas de carne/chancho, cajas de refresco, envases) y su umbral mínimo para alertar cuándo toca comprar.Se cargan las porciones disponibles del día para los platos que salen por tanda o se agotan rápido (ej. 25 chancho a la cruz, 18 picante mixto), dejando como sin límite los ítems de alta disponibilidad.Se registra el monto inicial de caja (cambio) al abrir.
>
> Flujo B: Atención en mesa y envío de comandaEl mesero selecciona una mesa (o cuenta Para llevar) y toca + Agregar pedido.Filtra por categoría (ej. Platos típicos, Sopas y picantes, Bebidas) y suma unidades.Si un plato está agotado (0), el sistema lo bloquea o pide confirmación especial; si está en stock bajo, muestra una alerta visual suave para que avise al cliente antes de ofrecerlo.Añade notas cortas ("sin ají", "bien cocido", "poco maní", "para llevar") y toca Enviar a cocina.Al enviar la comanda, se descuenta 1 porción del contador de Platos del día (y si hay reglas simples de unidad en bebidas/ítems directos, se actualiza su conteo; si hay error o merma, se registra como Merma/Ajuste con motivo).
>
> Flujo C: Cocina y despachoCocina ve las comandas ordenadas por antigüedad (Pendiente → Preparando → Listo).Cada tarjeta muestra Mesa, Hora, Platos y cantidades y Notas resaltadas.Al marcar Listo, avisa visualmente a salón/despacho para llevar el plato.
>
> Flujo D: Cobro, gastos rápidos y cierre de cajaAl terminar de comer, se revisa la cuenta de la mesa (o se suma un extra si pidieron algo más) y se registra el pago: Efectivo, QR o Mixto. La mesa pasa a Libre.Si durante el día salió plata para una compra urgente (hielo, refrescos, insumos), se anota en Gastos del día para no inflar la caja.Al cerrar, el sistema muestra Total vendido, Efectivo vs. QR, Gastos del día, Porciones restantes/vendidas y Chequeo rápido de insumos clave (Stock inicial + Compras - Stock final) para saber qué toca comprar.
>
> 3. Historias de usuario claveUS-01 (Mesero — Tomar pedido rápido): Como mesero en hora pico, quiero abrir una mesa, sumar platos y agregar notas cortas en pocos toques para tomar el pedido rápido sin equivocarme.US-02 (Mesero — Alerta de platos agotados): Como mesero, quiero ver en tiempo real qué platos del día quedan pocos o ya se agotaron para no ofrecer platos que ya no hay.US-03 (Cocina — Ver comandas claras): Como cocinero, quiero ver las comandas ordenadas por llegada con mesa y notas destacadas para preparar sin gritos ni papeles perdidos.US-04 (Dueña — Control de porciones e insumos): Como dueña, quiero cargar las porciones del día y registrar compras/chequeos rápidos de insumos clave para saber qué se está acabando y cuándo comprar sin pesar gramos.US-05 (Dueña — Cobro y cierre de caja): Como dueña, quiero registrar cobros en efectivo o QR y anotar gastos rápidos del día para cuadrar caja fácilmente al cierre.
>
> 4. Guía de pantallas para tus mockups (qué dibujar en cada una)Pantalla 1 — Mapa de Mesas (Home Mesero / Dueña):Grilla de mesas con estados claros: Libre (gris/verde suave), Ocupada (con monto actual y tiempo transcurrido), Por cobrar (destacada).Arriba: resumen rápido del día (mesas activas, venta acumulada, alerta de platos por agotarse) y botón + Cuenta / Para llevar.
>
> Pantalla 2 — Toma de Comanda (Modal o vista al tocar mesa):Buscador o pestañas de categorías (Principales, Sopas/Picantes, Bebidas, Extras). Cada plato muestra precio y badge de disponibilidad (ej. Quedan 4 en ámbar o Agotado en rojo).Carrito lateral/inferior con + / -, chips de notas rápidas (Sin ají, Bien cocido, Para llevar) y botón Enviar comanda.
>
> Pantalla 3 — Cocina / Comandas:Tarjetas en columnas o lista ordenada por hora de llegada (Pendiente, En preparación, Listo) con botones de avance rápido.
>
> Pantalla 4 — Stock (Porciones del Día + Insumos Clave):Pestaña "Platos del día": lista con contador editable (+1, -1, Editar tanda) y estado (OK, Bajo, Agotado).Pestaña "Insumos clave": ítems de compra frecuente (papas, carnes, bebidas, envases) con stock actual, botón + Compra, botón Chequeo cierre y alerta de reposición.
>
> Pantalla 5 — Cobro y Cierre de Caja:Detalle de consumo de la mesa, selector de método de pago (Efectivo / QR) y botón Cobrar y liberar mesa.Vista de cierre con total ventas, desglose efectivo/QR, gastos del día y botón Registrar gasto.
>
> 5. Consejos prácticos al armar los mockupsUsa datos reales del menú y contexto (ej. Mesa 4, Chancho a la cruz, Picante mixto, Sopa de maní, Fanta/Coca, Pago QR / Efectivo) para que tu amiga se vea operando ahí mismo. Hazlos clicables y aptos para celular/tablet (botones grandes, textos legibles, sin menús diminutos) para mostrárselos en mano o en pantalla.
>
> teniendo en cuenta que es un sistema para un restaurante semi informal, en Tarija-Yacuiba, tipico restaurante de comida tradicional.
>
> quiero hacer un boceto para presetnar, si bien en ese mini PRD manejamos una paleta de colores, para mi lo mas importante es una UI/UX clara. analiza el texto y dime tu opinion

- **L2 — Respuestas del humano a las cuatro decisiones:**

> 1. ¿Qué aparatos hay en el local hoy, o cuáles podés conseguir? — (custom) 1 celular por mesero + 1 laptop/pc en el local.
> 2. ¿Qué formas de pago acepta hoy el restaurante? — Efectivo, QR y pago mixto con montos
> 3. ¿Cómo se cierra una mesa donde nadie pagó? — Botón "cerró sin pago (fiado)" con nombre
> 4. ¿Cuántos insumos clave se cuentan al cierre? — (custom) el duenio decide

- **L3 — Decisión de secuencia:** el humano eligió cerrar los huecos del PRD antes de dibujar el boceto (opción "Primero ajusto el PRD con estos huecos").

- **L4 — Diseño y decisiones de identidad.** Creado `design/system.md` y `design/system.html`: dos registros (marca y operación), 42 tokens, movimiento con tres movimientos de operación y contrastes AA medidos. Identidad elegida: **Verde valle** (`--clay #3C5F3A`, `--clay-deep #2A4529`). Exploración `design/estado-variantes/01-tres-direcciones.html` con tres direcciones de estado (silencio, sello de comanda, barra de nivel); el humano eligió la **B (sello)**, aplicada con la frecuencia de A (solo se estampan agotado y reponer) y el `nivel` de C para porciones del día. `design/variante-shadcn/` queda archivado como evidencia: shadcn descartado para las pantallas de operación, aceptado solo como referencia para el cascarón si llega la implementación.

- **L5 — Notas de comanda.** Exploración `design/notas-comanda/01-tres-direcciones.html` con tres direcciones (anotación al pie, nota que reescribe el plato, banda a sangre). El humano eligió la **1 (anotación al pie)**. Queda escrita en el sistema con el riel de severidad que cubre su punto débil: preferencia con riel `--ink-faint`, alergia con riel `--danger`, texto en danger y sello `alergia` recto. Regla nueva: la nota nunca usa sello ni píldora. "Seis reglas duras" en `design/system.md`.
