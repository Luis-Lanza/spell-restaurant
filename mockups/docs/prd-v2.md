# PRD v2 — Sistema de operación para restaurante tradicional (Tarija / Yacuiba)

**Versión:** 2 · **Estado:** listo para boceto de UI · **Reemplaza:** PRD v1 (mini PRD de roles y flujos)

Cambios respecto del v1: el cierre de caja ahora cuadra contra la plata contada, los estados de comanda están completos, el "Listo" de cocina vuelve al salón, anular devuelve la porción, el pago mixto guarda el monto de cada parte, los fiados tienen nombre y la lista de insumos que se cuentan al cierre la decide la dueña.

---

## 1. Contexto y objetivo

Restaurante semi-informal de comida tradicional en Tarija / Yacuiba. No hay báscula ni depósito formal: hay una cocina, un salón chico, una laptop en el local y un celular por mesero. La dueña es la misma persona que cobra, compra y cierra la caja, así que la app tiene que ocupar minutos, no horas.

El objetivo no es digitalizar el restaurant completo. Es que el salón no grite, que no se ofrezca lo que ya no hay, que la caja cuadre y que al cierre se sepa qué comprar mañana. Todo lo que no sirva a esos cuatro resultados queda afuera.

---

## 2. Roles, aparatos y modos

| Rol | Aparato | Qué ve | Qué puede hacer |
| --- | --- | --- | --- |
| Dueña / Caja | Laptop del local, **modo Caja** (protegido con PIN) | Mapa de mesas, porciones del día, insumos, gastos, cierre | Cargar porciones y cambio inicial, registrar compras y gastos, cobrar, anular, ajustar, cerrar el día |
| Mesero/a | **Su celular**, un aparato por persona | Mapa de mesas y toma de comanda | Abrir mesa, sumar platos con notas, enviar comanda, marcar para cobrar |
| Cocina / Despacho | Laptop del local, **modo Cocina** (pantalla completa) | Cola de comandas por antigüedad | Avanzar estado en un toque o con las teclas 1 y 2 |

La laptop tiene dos modos excluyentes. **Modo Cocina** ocupa la pantalla completa, sin barras ni menús, un solo botón por tarjeta, y responde a las teclas `1` (Preparando) y `2` (Listo) para que el cocinero no tenga que apuntar con el mouse. **Modo Caja** se abre con PIN desde el mismo equipo y no se puede tener en paralelo a Cocina. Si el local crece, una segunda pantalla chica conectada a la laptop resuelve la convivencia; no es requisito de la v1.

---

## 3. Decisiones cerradas

| # | Decisión | Regla | Por qué |
| --- | --- | --- | --- |
| D1 | Efectivo esperado vs contado | El cierre calcula el efectivo esperado, pide el efectivo contado y muestra la diferencia | Sin ese número el cierre es un reporte, no un control |
| D2 | Origen del gasto | Cada gasto registra si salió de la caja o del bolsillo de la dueña | Solo el primero baja el efectivo esperado |
| D3 | Local-first | La app funciona sin conexión y sincroniza después; el estado de red es visible y nunca bloquea | El wifi del local no puede detener el servicio |
| D4 | Aviso de plato listo al salón | Un plato Listo se refleja en el mapa de mesas del mesero y en la cuenta para llevar | Sin esa vuelta, la cocina sigue gritando |
| D5 | Anulación y merma | Anular devuelve la porción; la merma y el ajuste piden motivo | Si las porciones no vuelven, el contador deja de ser confiable |
| D6 | Estados completos | Comanda: Pendiente → Preparando → Listo → Entregado, más Anulada | "Listo" sin "Entregado" no dice si el plato llegó a la mesa |
| D7 | QR sin verificación automática | La app pide confirmar a mano que el QR llegó; nunca simula una verificación | El QR boliviano no confirma solo |
| D8 | Día operativo | El día va de apertura a cierre, no por fecha de calendario | Se cierra después de medianoche |
| D9 | Para llevar con número propio | Cada cuenta para llevar tiene su número (#L1, #L2) | Cocina necesita saber a dónde va el plato |
| D10 | Varios meseros a la vez | La mesa muestra quién la atiende y los cambios de otros se ven sin recargar | Dos celulares sobre las mismas mesas |
| D11 | Una sola máquina | Cocina en pantalla completa con atajos de teclado; Caja con PIN | Comparten la laptop del local |
| D12 | Fiados visibles | Un nombre sin lista de deudas no sirve: el cierre muestra los fiados por cobrar | La plata que no entró tiene que estar en alguna parte |

---

## 4. Modelo de estados

### Mesa

| Estado | Evento | Nuevo estado | Quién |
| --- | --- | --- | --- |
| Libre | Abrir mesa | Ocupada | Mesero |
| Ocupada | Enviar comanda | Ocupada (con consumo) | Mesero |
| Ocupada | Pedir cuenta | Por cobrar | Mesero |
| Por cobrar | Sumar un pedido | Ocupada → vuelve a Por cobrar al terminar | Mesero |
| Por cobrar | Registrar cobro | Libre | Caja (PIN) |
| Por cobrar | Cerrar sin pago | Sin pago (fiado) | Caja (PIN) |
| Sin pago | Cobrar la deuda | Libre | Caja (PIN) |

### Comanda

| Estado | Evento | Nuevo estado | Quién |
| --- | --- | --- | --- |
| — | Enviar comanda | Pendiente | Mesero |
| Pendiente | Empezar | Preparando | Cocina |
| Preparando | Terminar | Listo | Cocina |
| Listo | Retirado del despacho | Entregado | Mesero o Cocina |
| Pendiente | Anular | Anulada | Caja o mesero con PIN |
| Preparando | Anular | Anulada | Caja o mesero con PIN |

### Línea de comanda

Una línea es un plato con su cantidad y sus notas. Estados: **Activa** y **Anulada**. Al anular una línea activa se devuelve una porción al contador del día. Anular una comanda anula todas sus líneas activas y devuelve esas porciones.

### Pago

| Estado | Evento | Nuevo estado | Quién |
| --- | --- | --- | --- |
| — | Registrar cobro | Cobrado (efectivo, QR o mixto) | Caja (PIN) |
| — | Cerrar sin pago | Fiado (con nombre) | Caja (PIN) |
| Fiado | Cobrar la deuda | Cobrado | Caja (PIN) |

El pago mixto guarda dos montos: **parte en efectivo** y **parte por QR**. La suma tiene que dar el total de la cuenta; si no da, no se puede confirmar.

### Día operativo

| Estado | Evento | Nuevo estado | Quién |
| --- | --- | --- | --- |
| Cerrado | Abrir día (cambio inicial + porciones) | Abierto | Caja (PIN) |
| Abierto | Cerrar día (conteo y diferencia) | Cerrado | Caja (PIN) |

No se puede cerrar el día con mesas en estado Ocupada o Por cobrar. Las mesas sin pago son la excepción: se cierran como fiado y quedan pendientes de cobro.

---

## 5. Flujos

### Flujo A — Preparación del día

1. Caja abre el día con el **monto inicial de cambio** (efectivo con el que arranca la caja).
2. Carga las **porciones del día** solo de los platos que salen por tanda o se agotan rápido (ej. 25 chancho a la cruz, 18 picante mixto). Los platos de alta disponibilidad quedan **sin límite** y no se cuentan.
3. Registra lo que entró de **insumos** como compra, con cantidad y unidad (bolsas, arrobas, cajas, unidades).
4. Revisa la lista de **insumos bajo umbral** y decide qué comprar.

### Flujo B — Atención en mesa y envío de comanda

1. El mesero toca una mesa libre, o **+ Para llevar**, que crea una cuenta con número propio (#L1, #L2…).
2. Toca **+ Agregar pedido**. Filtra por categoría: Platos típicos, Sopas y picantes, Bebidas, Extras.
3. Cada plato muestra precio y disponibilidad. Con **0 porciones** el plato se bloquea; si el mesero insiste, pide confirmación especial y deja registro. Con **stock bajo** se muestra un aviso suave (no un bloqueo) para que avise al cliente antes de ofrecerlo.
4. Suma unidades y, si hace falta, agrega **notas a esa línea**: sin ají, bien cocido, poco maní, para llevar. Las notas son del plato, no de la mesa.
5. Toca **Enviar comanda**. La comanda nace en Pendiente, aparece en Cocina y **descuenta una porción** por unidad enviada.
6. Si se equivocó o el cliente se arrepiente, **anula la línea** con PIN: la porción vuelve y queda registrada la anulación.

### Flujo C — Cocina y despacho

1. Cocina ve las comandas **ordenadas por hora de llegada**, no por mesa. Pendiente, Preparando y Listo son columnas o bloques con el mismo orden.
2. Cada tarjeta muestra **mesa o número de para llevar, hora, platos con cantidad y las notas resaltadas** sobre el plato que corresponde.
3. Un toque (o la tecla `1`) pasa a Preparando; otro toque (o `2`) pasa a Listo.
4. Al pasar a Listo, el **celular del mesero muestra el aviso** en el mapa de mesas ("Mesa 4 · 2 listos") y en la cuenta para llevar.
5. Cuando el plato sale del despacho, se marca **Entregado**. Las tarjetas llevan tiempo encima de un umbral de aviso, para que un plato olvidado se vea.

### Flujo D — Cobro, gastos y cierre

1. El mesero marca la mesa **Para cobrar** cuando el cliente pide la cuenta.
2. La dueña abre la cuenta en modo Caja: ve el detalle línea por línea, con las anuladas tachadas y su motivo.
3. Elige medio de pago:
   - **Efectivo:** monto y confirmación.
   - **QR:** muestra el monto y pide **confirmar que el pago llegó**. La app no verifica nada.
   - **Mixto:** pide monto en efectivo y monto por QR; si no suman el total, no deja confirmar.
4. La mesa pasa a **Libre**.
5. Si el cliente no pagó, se cierra **sin pago (fiado)** con nombre y monto. No suma a la caja y queda en la lista de deudas.
6. Durante el día, todo gasto urgente (hielo, refrescos, insumos) se anota con monto, motivo y **origen** (caja o bolsillo de la dueña).
7. Al cerrar: conteo de efectivo, diferencia, porciones restantes y chequeo de insumos.

---

## 6. Cierre de caja

El cierre se muestra en este orden, porque es el orden en que la dueña piensa:

1. **Total vendido** (cobrado hoy).
2. **Desglose por medio:** efectivo cobrado, QR cobrado y, dentro del total, cuánto del mixto fue efectivo y cuánto QR.
3. **Cambio inicial** con el que se abrió el día.
4. **Gastos del día**, separados por origen: pagados desde la caja y pagados de bolsillo.
5. **Efectivo esperado** (fórmula abajo).
6. **Efectivo contado** — lo escribe la dueña con la plata en la mano.
7. **Diferencia** (fórmula abajo), con semáforo.
8. **Fiados del día** con nombre y monto, y total pendiente de días anteriores.
9. **Porciones del día**: iniciales, vendidas, merma, ajustes y restantes.
10. **Insumos**: consumo del día y lista de lo que toca comprar.

### Fórmulas

```
Efectivo esperado = cambio inicial + cobros en efectivo − gastos pagados desde la caja

Diferencia = efectivo contado − efectivo esperado

Porciones restantes = porciones iniciales − vendidas − merma + ajustes

Consumo de insumo = stock inicial + compras − stock final
```

En los cobros en efectivo se incluye la **parte en efectivo del pago mixto**. Los gastos pagados de bolsillo no tocan el efectivo esperado: se informan aparte para saber cuánto puso la dueña.

### Semáforo de la diferencia

| Diferencia | Color | Qué pide la app |
| --- | --- | --- |
| 0 | Verde | Nada: cierra directo |
| Hasta ± Bs 5 | Ámbar | Confirmar que está bien y cerrar |
| Más de ± Bs 5 | Rojo | Nota obligatoria explicando la diferencia antes de cerrar |

El cierre no se bloquea nunca: se registra, con nota cuando hace falta. La app no esconde un descuadre, lo deja escrito.

### Chequeo de insumos

Solo se cuentan los insumos marcados como **"se cuenta al cierre"**. Para cada uno se pide el stock final en su unidad. La app calcula el consumo del día y marca reposición cuando el stock final queda en el umbral o por debajo. La recomendación de diseño es **5 a 8 ítems**, para que el cierre completo no pase de 2 minutos.

---

## 7. Insumos configurables

La dueña define la lista; la app no la impone. Cada insumo tiene:

| Campo | Ejemplo | Regla |
| --- | --- | --- |
| Nombre | Papa | Obligatorio |
| Unidad | bolsa, arroba, caja, unidad, envase | Obligatorio, texto libre corto |
| Umbral mínimo | 2 bolsas | En la misma unidad que el stock |
| Se cuenta al cierre | Sí / No | Solo los marcados aparecen en el cierre |

No se pide peso en gramos ni conversión de unidades en la v1. Si un insumo se compra en arrobas y se usa por bolsas, se lleva en la unidad en que se compra.

---

## 8. Notas y presupuesto de toques

Las notas son **por plato**, no por mesa ni por comanda. "Sin ají" pertenece al picante mixto, no a la mesa entera, y tiene que viajar hasta la tarjeta de cocina resaltada sobre ese plato.

Chips rápidos: Sin ají · Bien cocido · Poco maní · Para llevar · Sin cebolla. Más un campo corto libre.

**Presupuesto de toques:** un pedido de 4 platos con una nota se completa en **8 toques o menos**. El conteo de referencia: mesa (1), + Agregar pedido (1), cuatro platos (4), nota (1), Enviar comanda (1). Este número es la métrica que se verifica en el boceto.

---

## 9. Reglas de UI/UX medibles

| Regla | Valor | Motivo |
| --- | --- | --- |
| Altura mínima de toque | 56 px | Se usa de pie y con una mano |
| Tipografía base | 17–18 px | Lectura bajo el sol de Yacuiba |
| Color | Nunca solo: palabra + ícono + color | Daltonismo y reflejo |
| Acción primaria | Una por pantalla, abajo | Zona del pulgar |
| Navegación | Hoja a pantalla completa, no modales apilados | En celular, un modal sobre otro esconde el carrito |
| Contraste | Alto; prohibido gris claro sobre blanco | Uso al sol |
| Precios | Formato `Bs 25` | Formato boliviano, no `$` |
| Cocina | Fondo oscuro opcional, tarjetas grandes, un botón por tarjeta | Manos ocupadas, ambiente de cocina |
| Textos | Sin abreviaturas internas ni jerga de software | Lo usan personas que no viven en una app |

---

## 10. Las seis pantallas

### Pantalla 1 — Mapa de mesas (celular 390×844)

- **Quién:** mesero (dueña en modo Caja, misma vista con acciones extra).
- **Qué se ve:** grilla de mesas con estado — Libre (suave), Ocupada (con monto actual, tiempo transcurrido y quién la atiende), Por cobrar (destacada), y una franja de cuentas para llevar con su número. Arriba, resumen del día: mesas activas, venta acumulada y aviso de platos agotados o por agotarse.
- **Acción primaria:** `+ Agregar pedido` en la mesa seleccionada; abajo, `+ Para llevar`.
- **Aviso de cocina:** sobre la mesa aparece "2 listos" cuando hay platos esperando salir.
- **Vacío:** sin mesas abiertas, la grilla se ve con todas libres y el resumen en cero.
- **Datos reales:** Mesa 1 a Mesa 8, Para llevar #L1.
- **Error:** sin conexión, una banda arriba dice "Sin conexión · se guarda igual".

### Pantalla 2 — Toma de comanda (celular 390×844, hoja completa)

- **Quién:** mesero.
- **Qué se ve:** pestañas de categoría (Platos típicos, Sopas y picantes, Bebidas, Extras) y buscador. Cada plato con precio y badge de disponibilidad: `Quedan 4` en ámbar, `Agotado` en rojo con texto e ícono. Carrito abajo con + / − y subtotal.
- **Notas:** se abren por plato, con chips rápidos.
- **Acción primaria:** `Enviar comanda` con el total de ítems a la vista.
- **Vacío:** carrito vacío muestra "Todavía no agregaste nada".
- **Error:** plato agotado elegido → confirmación especial explícita, nunca un bloqueo silencioso.
- **Datos reales:** Chancho a la cruz, Picante mixto, Sopa de maní, Fanta, Coca.

### Pantalla 3 — Cocina / comandas (laptop 1280×800, pantalla completa)

- **Quién:** cocina y despacho.
- **Qué se ve:** columnas Pendiente · Preparando · Listo, cada una ordenada por hora de llegada. Tarjeta con mesa o #L, hora, platos con cantidad y notas resaltadas. Tiempo transcurrido visible.
- **Acción primaria:** un botón por tarjeta para avanzar de estado; teclas `1` y `2` para las dos primeras tarjetas.
- **Vacío:** "No hay comandas" en grande, sin mensajes técnicos.
- **Error:** sin conexión, la cola de la propia máquina sigue funcionando y se avisa al sincronizar.

### Pantalla 4 — Stock: porciones del día e insumos (laptop 1280×800)

- **Quién:** dueña.
- **Qué se ve:** dos pestañas. **Platos del día**: lista con contador, cantidad inicial, vendidas, merma y estado (OK / Bajo / Agotado), con edición por tanda. **Insumos**: lista con stock actual en su unidad, umbral, casilla `Se cuenta al cierre`, botón `+ Compra`, precio unitario y alta/edición del catálogo, más la alerta de reposición. El conteo de esos insumos no se hace acá: se hace al cerrar (pantalla de cierre de caja).
- **Acción primaria:** `+ Compra` en insumos; editar tanda en porciones.
- **Vacío:** sin porciones cargadas, la app recuerda que los platos quedan sin límite hasta cargarlas.
- **Error:** intentar dejar un contador negativo se rechaza con motivo.

### Pantalla 5 — Cobro (laptop 1280×800, modo Caja)

- **Quién:** dueña.
- **Qué se ve:** detalle de la cuenta línea por línea, anuladas tachadas con motivo, total, y selector **Efectivo / QR / Mixto**. En mixto, dos campos de monto y la comprobación de que suman el total. Botón secundario: `Cerró sin pago (fiado)` con nombre.
- **Acción primaria:** `Cobrar y liberar mesa`.
- **Error:** QR exige confirmación manual del pago recibido; montos que no suman no dejan confirmar.
- **Nota de demo:** el diseño es el mismo en celular; solo cambia el ancho.

### Pantalla 6 — Cierre de caja (laptop 1280×800, modo Caja)

- **Quién:** dueña.
- **Qué se ve:** los diez bloques del punto 6, en ese orden, y el botón `Registrar gasto` siempre a mano.
- **Acción primaria:** `Cerrar el día`.
- **Error:** diferencia fuera de rango pide nota; mesas abiertas impiden cerrar y se listan con enlace directo.
- **Datos reales:** total vendido del día, efectivo y QR, gastos por hielo y refrescos.

---

## 11. Sin conexión

- Todo lo que hace el mesero funciona sin red: abrir mesa, sumar platos, enviar comanda a la cola local.
- La comanda enviada sin red queda **guardada y marcada como pendiente de envío**; sale sola al volver la conexión.
- Cocina ve las comandas que llegan por la red del local; si la red se cae en medio de un envío, la comanda no se pierde: queda pendiente y se reintenta.
- El estado de conexión es una banda discreta, nunca un modal que tape el trabajo.
- Dos celulares sin red sobre la misma mesa no se pisan por comanda completa: la mezcla se resuelve **por línea**, para no perder platos.

---

## 12. Permisos y PIN

Un PIN de 4 dígitos, no un login. Protege lo que mueve plata o inventario y se pide una vez por sesión de trabajo de la máquina.

| Acción | PIN |
| --- | --- |
| Abrir mesa, sumar plato, enviar comanda, avanzar estado | No |
| Entrar al modo Caja desde la laptop | Sí |
| Anular línea o comanda | Sí |
| Registrar merma o ajuste | Sí |
| Cobrar, cerrar sin pago, cobrar deuda | Sí |
| Editar porciones del día, registrar compra | Sí |
| Cerrar el día | Sí |

El PIN no es seguridad fuerte y no se presenta como tal: es control de quién hizo qué en un aparato compartido.

---

## 13. Historias de usuario

**US-01 — Tomar pedido rápido (mesero).** Como mesero en hora pico, quiero abrir una mesa y sumar platos con notas en pocos toques para no equivocarme.
*Aceptación:* un pedido de 4 platos con una nota se completa en 8 toques o menos; el carrito muestra subtotal actualizado después de cada toque; la comanda enviada aparece en cocina en menos de 2 segundos con las notas en su plato.

**US-02 — Alerta de agotados (mesero).** Como mesero, quiero ver qué platos quedan pocos o se agotaron para no ofrecer lo que no hay.
*Aceptación:* un plato con 0 porciones no se puede enviar sin confirmación especial; uno con stock bajo muestra aviso ámbar con el número de porciones restantes; el mapa de mesas avisa cuántos platos están agotados.

**US-03 — Comandas claras (cocina).** Como cocinero, quiero las comandas por orden de llegada con mesa y notas destacadas para preparar sin gritos ni papeles.
*Aceptación:* la cola está ordenada por hora de llegada; cada tarjeta muestra mesa o #L, hora, platos, cantidades y notas resaltadas; un toque cambia de estado y el cambio se ve reflejado en el celular del mesero.

**US-04 — Control de porciones e insumos (dueña).** Como dueña, quiero cargar porciones del día y registrar compras y chequeos sin pesar gramos.
*Aceptación:* cada plato del día acepta cantidad inicial y edición por tanda; anular devuelve la porción; la merma pide motivo; el cierre muestra vendidas, merma, ajustes y restantes, y la suma cuadra con la fórmula.

**US-05 — Cobro y cierre (dueña).** Como dueña, quiero registrar cobros en efectivo, QR o mixto y anotar gastos para cuadrar la caja.
*Aceptación:* un cobro en efectivo suma al efectivo esperado; un QR exige confirmación manual; un mixto guarda ambos montos y no confirma si no suman; el cierre muestra efectivo esperado, contado y diferencia con semáforo.

**US-06 — Aviso de plato listo (mesero).** Como mesero, quiero enterarme en mi celular cuando una comanda está lista para llevarla sin que cocina me grite.
*Aceptación:* al pasar a Listo, el mapa de mesas muestra "N listos" sobre la mesa; la cuenta para llevar muestra el aviso con su número; el aviso desaparece al marcar Entregado.

**US-07 — Ajustes con motivo (dueña).** Como dueña, quiero corregir un error o una merma sin que el contador mienta.
*Aceptación:* la merma pide motivo y descuenta porciones; el ajuste permite subir o bajar y pide motivo; ambos aparecen en el cierre y explican la diferencia entre lo enviado a cocina y lo vendido.

**US-08 — Fiado con nombre (dueña).** Como dueña, quiero cerrar una mesa sin pago dejando constancia de quién debe.
*Aceptación:* cerrar sin pago pide nombre y monto; no suma a la caja del día; la deuda aparece en el cierre y se puede cobrar después, pasando a Libre.

**US-09 — Chequeo de cierre (dueña).** Como dueña, quiero saber qué comprar mañana sin contar todo el depósito.
*Aceptación:* solo se cuentan los insumos marcados; la app calcula stock inicial + compras − stock final; los que quedan en el umbral o por debajo aparecen en la lista de reposición.

---

## 14. No objetivos de la v1

- Facturación con SIN.
- División de cuenta entre comensales.
- Propinas.
- Tarjeta y transferencia bancaria (solo efectivo, QR y mixto).
- Inventario en gramos o con conversión de unidades.
- Reportes históricos, comparación entre días o entre meses.
- Multi-sucursal y multiusuario con cuentas propias.
- Impresión de comandas o de recibos.

---

## 15. Preguntas abiertas

| Pregunta | Recomendación | Consecuencia si cambia |
| --- | --- | --- |
| ¿Dónde vive la laptop, en cocina o en el mostrador? | En cocina o despacho, que es donde hay que ver la cola; la dueña cobra desde ahí mismo | Si queda en el mostrador y la cocina está lejos, la cola no se lee y hace falta la segunda pantalla o impresión térmica |
| ¿Se puede anular cuando la dueña no está? | El mesero puede anular su propia línea recién enviada, dentro de los 2 minutos, con PIN; después solo la dueña | Si no, un error del mesero espera hasta que vuelva la dueña |
| ¿Se agrega una segunda pantalla en cocina? | Opcional, no requisito de la v1 | Sin ella, modo Cocina y modo Caja se turnan la laptop |
| ¿El cierre permite seguir vendiendo después de contar? | No: cerrar es cerrar; si se reabre, queda un registro de reapertura | Evita cierres "a medias" que después no cuadran |

---

## 16. Métricas de éxito del boceto

| Métrica | Objetivo |
| --- | --- |
| Toques por pedido de 4 platos con una nota | 8 o menos |
| Tiempo de cierre completo con conteo | 2 minutos o menos |
| Platos ofrecidos que ya no hay ("cero no hay" sorpresas) | 0 en la demo |
| Diferencia de caja explicada al cierre | Siempre con causa escrita |
| Pantallas por rol | Mesero 2, Cocina 1, Dueña 3 |
