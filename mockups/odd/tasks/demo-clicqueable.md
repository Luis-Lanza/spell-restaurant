# Demo clickeable · React + Vite + TypeScript

Una app que reproduce **el día del restaurante** con las siete pantallas ya dibujadas, para que la dueña vea un sistema que responde de verdad y no siete dibujos.

Los mockups de `design/mockups/` siguen siendo la fuente de verdad visual: la app los implementa, no los reinterpreta.

## Specs

- **S1** (pedido textual): «ahora siguiendo estos mockups quiero crear la demo clickeable e interactuable, en react con vite y ts».
- **S2** Fidelidad al sistema cerrado: los tokens, tipografías, tamaños, radios y tiempos salen de `design/system.md`. Dos registros: **Marca** (portada, ≤320 ms) y **Operación** (tinta, 120–200 ms). Estado = sello, magnitud = nivel, nota = `↳`. La identidad nunca acciona.
- **S3** Los flujos funcionan de punta a punta, no son pantallas sueltas: la mesa abre la comanda, la comanda llega a cocina, cocina tildea por plato, el mesero marca `Ya los llevé`, el cobro **libera la mesa** y el cierre lee lo que de verdad pasó en el día.
- **S4** Castellano boliviano neutro (tuteo): «Tocá», «Elegí», «Volvé». Precios `Bs 25` con `tabular-nums`. Ningún texto en inglés visible.
- **S5** La caja pide PIN: sin PIN no se entra a cobro ni a cierre. Cocina no pide PIN.
- **S6** La demo vive un día con los datos reales del restaurante (mesas 4, 6 y 3; carta con precios; venta del día Bs 3.240) y **sobrevive un refresh** (localStorage). Hay una acción explícita para reiniciar el día y volver al estado inicial.
- **S7** Sin dependencias de diseño externas: ni Tailwind, ni shadcn, ni librería de animación. CSS propio con los tokens del sistema y Web Animations API, como en los mockups.
- **S8** Accesible: foco visible en todo control, teclado en cocina (`1`/`2`) y en el PIN, roles y `aria-label` donde el ícono es la única etiqueta, `prefers-reduced-motion` respetado en todo movimiento.
- **S9** Ninguna acción queda en silencio ni promete lo que no hace: lo que se toca produce un cambio real o un aviso explícito.
- **S10** (pedido textual): «preparemos la presentacion pa». La demo se puede presentar sin ayuda del que la construyó: arranca con un comando, se puede reiniciar el día en un toque si la presentación se desordena, y el guion dice qué tocar, qué decir y qué preguntar en cada paso. El reinicio vive en el chrome de la demo (fuera del artboard), nunca en el producto.
- **S11** (pedido textual): «revisa esta parte, de mobile, no coincide con el flujo que hicimos en los mockups, revisa el gentle design», y después «Revisa bien los mockups, habia 3 pantallas para el mesero... las mesas, seleccionar platos, luego notas y por ultimo comanda tomada, revisa biennnn». El mesero tiene **cuatro pantallas**: el mapa (`02-mapa-de-mesas.html`) y las **tres** del teléfono de `01-toma-de-comanda.html` — **(1) elegir platos**, **(2) notas** (el pedido con una fila de nota por línea, los seis chips y la vista previa «Cocina va a leer») y **(3) comanda tomada** (tilde, ticket «Lo que recibe la cocina» y dos salidas). Las notas no son un campo suelto ni se fusionan con otra pantalla; el envío sale de la pantalla de notas, no de la de elegir. **Decisión del humano: solo chips de catálogo, sin texto libre.** Lo que el dominio no tiene (los `lugares` de la mesa) no se inventa.

## Tasks

| ID | Qué | Specs | Ruta |
| --- | --- | --- | --- |
| T1 | Scaffold: Vite + React + TS en `app/`, tokens y tipografía base, shell de dispositivos, router, typecheck y build verdes | S1 S2 S7 | `app/` |
| T2 | Dominio y store: tipos, reducer, seed del día y persistencia en localStorage | S3 S6 | `app/src/domain/` |
| T3 | Portada: marca, modos, PIN de caja, entrada a la app | S5 S8 | `/` |
| T4 | Mapa de mesas: grilla, estados, hoja del pase con `Ya los llevé`, cuentas para llevar | S3 | `/mesas` |
| T5 | Toma de comanda: menú, stepper, notas por línea, enviar a cocina | S3 S4 | `/mesas/:id` |
| T6 | Cocina: tres columnas, tilde por plato, entregado bloqueado, teclas 1 y 2 | S3 S8 | `/cocina` |
| T7 | Cobro: cuentas, efectivo/QR/mixto, vuelto, fiado con nombre, cobrar y liberar la mesa | S3 S5 | `/caja` |
| T8 | Cierre: la resta, semáforo, nota obligatoria, paso de conteo de insumos | S3 S5 | `/caja/cierre` |
| T9 | Preparación del día: platos e insumos, `+ Tanda`, catálogo con alta, edición, archivar y borrar | S2 S3 | `/preparacion` |
| T10 | Recorrido completo verificado de punta a punta, build estático y guion de demo | S3 S9 | — |
| T11 | Presentación lista: comando único de arranque, reinicio del día en el chrome de la demo, README real de `app/` y guion con checklist previa | S6 S9 S10 | `app/`, `docs/demo.md` |
| T12 | Toma de comanda fiel al mockup 01: las tres pantallas del teléfono (elegir platos / notas / comanda tomada), notas por catálogo de chips con vista previa «Cocina va a leer», «Revisar y enviar», ticket de lo que recibe la cocina y dos salidas | S2 S3 S11 | `/mesas/:id` |
| T13 | Mapa de mesas fiel al mockup 02: segmentado Mesas / Para llevar, resumen «N abiertas · Bs X hoy · N AGOTADOS», sello con tilde en el estado `N listo`, tarjeta invertida con «Por cobrar · tiempo» y hoja del pase intacta | S2 S11 | `/mesas` |

## Log

- **L1** (pedido del humano, textual): «bien! ahora siguiendo estos mockups quiero crear la demo clickeable e interactuable, en react con vite y ts».
- **L2** (contexto del humano, textual, sobre el fin de la demo): «como mockup-demo para ofrecer al cliente y mostrarle».
- **L3** (pedido del humano, textual): «preparemos la presentacion pa». T11 abre: el día simulado tiene que poder volver al inicio sin caminar el cierre (que en un día desordenado pide nota de descuadre), y el que presenta tiene que poder arrancar todo con un comando.
- **L4** (pedido del humano, textual): «revisa esta parte, de mobile, no coincide con el flujo que hicimos en los mockups, revisa el gentle design», con la captura de la comanda de la app al lado del mockup 01. Diagnóstico: T5 se implementó con una sola pantalla (se saltó la revisión y la confirmación) y con un input de texto libre en vez del catálogo de notas; las pestañas pasaron de subrayado a píldora y la fila sin cantidad perdió el botón `+`. T12 abre con la decisión del humano de volver a **solo chips**.
- **L5** (corrección del humano, textual): «Revisa bien los mockups, habia 3 pantallas para el mesero... las mesas, seleccionar platos, luego notas y por ultimo comanda tomada, revisa biennnn». Corrige el encuadre del padre: la pantalla del medio **es la de notas** (no una «revisión» genérica), el envío sale de ahí, y el **mapa de mesas** también se separó del mockup 02 (segmentado Mesas / Para llevar, resumen con `hoy` y sello `N AGOTADOS`, tilde en el sello, «Por cobrar · tiempo» en la tarjeta invertida). T13 abre para el mapa.
