# Sistema Salón — restaurante de comida tradicional (Tarija / Yacuiba)

Sistema de diseño del producto de operación descrito en `docs/prd-v2.md`. Deriva su **estructura** del sitio de referencia `https://www.stepbro.site/` y **no** su paleta.

## Qué tomamos de la referencia

| Tomado | Cómo se adapta acá |
| --- | --- |
| Escala tipográfica de 7 pasos con interlineado apretado en display | Igual escala, pero el display solo vive en el registro de marca: en operación el texto grande es la acción, no un titular |
| Botón píldora de alto contraste en negro | La acción primaria es tinta, nunca un color de marca; el color de marca identifica, no acciona |
| Superficies con radio 24, padding 24, borde casi invisible y sombra mínima | Igual, con una excepción: la hoja que sube sí lleva sombra, porque flota sobre trabajo en curso |
| Grilla de espaciado de 8 px con utilidades | Igual, en pasos de 4 |
| Nombres de rol semánticos en lugar de nombres de color | Igual, y con una regla extra: los estados operativos tienen sus propios roles y no se mezclan con la identidad |
| Transiciones de elemento compartido con easing de firma | Solo en marca; en operación se reduce a tres micro-movimientos |

## Qué rechazamos

| Rechazado | Por qué |
| --- | --- |
| Su paleta (OLED negro puro, superficies frías) | El local es cálido, con madera y luz de valle; el negro puro cansa al sol y ensucia los colores de estado |
| Ventanas que se abren con flip, multi-ventana estilo escritorio | El trabajo no es multitarea de escritorio: es una cola. La metáfora correcta es la fila que avanza |
| Glass, blur y desenfoques de fondo | Cuestan cuadros por segundo en un celular de gama media y bajan el contraste justo donde hace falta |
| Overshoot elástico en botones | Un rebote en "Cobrar" no es encanto, es duda |
| Animación de scroll y parallax | Nadie hace scroll con una bandeja en la mano |

## Los dos registros

El sistema tiene dos velocidades. Confundirlas es el error que arruina este tipo de producto.

| | Registro **Marca** | Registro **Operación** |
| --- | --- | --- |
| Dónde | Portada, presentación, login, estados vacíos | Comanda, cocina, caja, cierre |
| Tipografía | Display apretado, escalas grandes | Cuerpo 17–18, etiquetas 13 |
| Color | Puede usar clay y maize libremente | Tinta, superficies, y los roles de estado |
| Movimiento | Hasta 500 ms, elemento compartido, easing de firma | 120–200 ms, tres movimientos y nada más |
| Meta | Que se vea bien | Que no falle a las 13:30 |

## Color

### Base y superficies

| Token | Valor | Uso |
| --- | --- | --- |
| `--paper` | `#F6F3ED` | Fondo de pantalla. Papel cálido, no blanco |
| `--surface` | `#FFFFFF` | Tarjetas y hojas |
| `--surface-sunken` | `#EFEBE3` | Zonas hundidas: filas alternadas, inputs deshabilitados |
| `--line` | `#E2DCD1` | Bordes de 1 px. Reemplazan a las sombras |
| `--line-strong` | `#CFC7B8` | Bordes de campos enfocados y separadores fuertes |

### Tinta

| Token | Valor | Uso |
| --- | --- | --- |
| `--ink` | `#1A1613` | Texto principal y fondo de la acción primaria |
| `--ink-soft` | `#5E564C` | Texto secundario, metadatos, descripciones |
| `--ink-faint` | `#8A8073` | Solo íconos y divisores, nunca texto que importe |
| `--ink-inverse` | `#FFFDF8` | Texto sobre tinta o sobre clay |

### Identidad (registro marca)

| Token | Valor | Uso |
| --- | --- | --- |
| `--clay` | `#3C5F3A` | Identidad: logotipo, acentos de sección, portada |
| `--clay-deep` | `#2A4529` | Estado presionado de la identidad |
| `--maize` | `#D9A03C` | Acento secundario, solo en marca. Nunca como texto sobre papel (contraste 2.1) |

### Acción

| Token | Valor | Uso |
| --- | --- | --- |
| `--action` | `#1A1613` | Fondo de la acción primaria de cada pantalla |
| `--action-hover` | `#2B241E` | Hover |
| `--action-pressed` | `#000000` | Presionado |
| `--action-soft` | `#EDE8DF` | Acción secundaria sobre papel |

La acción primaria es tinta, no clay. Así la identidad nunca compite con un estado ni con un rojo de error.

### Estado (semántica operativa)

| Token | Valor | Uso |
| --- | --- | --- |
| `--ok` | `#2E6B45` | Mesa libre, comanda entregada, insumo sobre umbral |
| `--ok-soft` | `#E4EFE6` | Fondo de estado OK |
| `--warn` | `#8A5A0B` | Quedan pocas porciones, stock bajo, diferencia chica de caja |
| `--warn-soft` | `#FBEED2` | Fondo de aviso suave |
| `--danger` | `#A3261F` | Agotado, anulado, descuadre, acción destructiva |
| `--danger-soft` | `#F9E3E0` | Fondo de peligro |
| `--info` | `#2C5C7E` | Información neutral: sin conexión, sincronizando |

Cada rol de estado tiene **siempre** palabra e ícono además del color. El color es el tercer canal, nunca el único.

### Cómo se dibuja el estado

La señal se gasta solo en la **excepción**. Si tres estados gritan igual, ninguno avisa: el color se vuelve ruido de fondo y se pierde el caso que bloquea.

| Nivel | Cómo se ve | Cuándo |
| --- | --- | --- |
| **Sin marca** | Nada. La fila, la palabra o el propio componente ya dicen el estado | Disponible, OK, Libre, Entregado |
| **Sello de aviso** | Recuadro recto, borde del color del rol, mayúsculas espaciadas, sin fondo | `quedan 4`, `bajo`, `2 listos`, `sin conexión` |
| **Sello bloqueante** | Igual, pero rotado −3° y en `--danger` | `agotado`, `reponer`, descuadre de caja |

**Especificación del sello** (`stamp`):

| Propiedad | Valor |
| --- | --- |
| Tamaño | `11px` en listas densas, `13px` cuando es la señal principal de la pantalla |
| Peso y caja | `700`, mayúsculas, `letter-spacing: .1em` |
| Borde | `1.5px solid currentColor` |
| Radio | `2px`. Esquina viva: no es una píldora |
| Padding | `2px 6px` |
| Fondo | Ninguno. Nunca relleno de color |
| Rotación | Solo el sello bloqueante, `rotate(-3deg)` |

El sello viene del papel de la comanda y del sello de goma: es la identidad que este producto no puede importar de ninguna librería. **La píldora con fondo queda prohibida como lenguaje de estado.**

### Mesa: el estado es el cuerpo

La tarjeta de mesa no lleva sello de estado; el estado es la tarjeta misma: borde fino cuando está libre, borde de 2 px en tinta cuando está ocupada, tinta plena e invertida cuando está por cobrar. El único sello que entra es el de platos listos, en la esquina.

### Nivel: solo donde hay magnitud

`nivel` es una barra de `64 × 6px` con radio 3 px, relleno `--ok` o `--warn`, y la marca del umbral como línea de 2 px cuando existe. Se usa **solo** en porciones del día y en insumos contra su umbral, porque ahí el número solo no dice si cuatro es poco. Prohibida para estados sin magnitud: por cobrar, libre, ocupada.

Contraste verificado (WCAG AA): `--ink`/`--paper` 16.2, `--ink-soft`/`--paper` 6.5, `--clay`/`--paper` 6.6, `--ink-inverse`/`--clay` 7.2, `--ok`/`--ok-soft` 5.4, `--warn`/`--warn-soft` 5.2, `--danger`/`--danger-soft` 6.0, `--ink-inverse`/`--action` 18.0.

### Alternativas de identidad

Si clay no convence, el sistema se re-tiñe cambiando **solo** `--clay`, `--clay-deep` y `--maize`. Los demás roles no se tocan.

| Dirección | `--clay` | `--clay-deep` | `--maize` | Cuándo |
| --- | --- | --- | --- | --- |
| Barro | `#A8412A` | `#7E2F1D` | `#D9A03C` | Comida de olla, horno de barro |
| Vino de altura | `#7B2B3E` | `#5A1E2C` | `#C98A4B` | Vinos de Tarija, mantelería, algo más formal |
| Verde valle (elegida) | `#3C5F3A` | `#2A4529` | `#D9A03C` | Verde de cerro, mercado, fresco |

## Tipografía

| Rol | Familia | Peso | Tamaño / interlineado | Uso |
| --- | --- | --- | --- | --- |
| `display` | Bricolage Grotesque | 600 | 56 / 0.95, tracking −0.02em | Solo marca |
| `title-1` | DM Sans | 600 | 28 / 1.1 | Título de pantalla en laptop |
| `title-2` | DM Sans | 600 | 22 / 1.2 | Título de hoja o tarjeta |
| `body` | DM Sans | 400 | 17 / 1.45 | Texto de operación. Mínimo del sistema |
| `body-strong` | DM Sans | 600 | 17 / 1.45 | Montos, nombres de plato |
| `body-sm` | DM Sans | 400 | 15 / 1.4 | Metadatos: hora, mesa, cantidades |
| `label` | DM Sans | 600 | 13 / 1.2, tracking +0.04em, mayúsculas | Etiquetas de campo y de estado |
| `number` | DM Sans con `font-variant-numeric: tabular-nums` | 600 | según contexto | Todo monto y todo contador se alinea en columna |

Los artboards HTML usan la pila del sistema porque no pueden depender de fuentes remotas. DM Sans y Bricolage Grotesque se declaran acá y se cargan recién en la implementación.

Reglas: nunca menos de 15 px; el cuerpo de operación nunca baja de 17; los montos siempre tabulares; nada de mayúsculas sostenidas en párrafos.

## Espaciado

Grilla de 8 con medio paso de 4.

| Token | Valor | Uso |
| --- | --- | --- |
| `--sp-1` | `4px` | Separación entre ícono y texto |
| `--sp-2` | `8px` | Dentro de un chip |
| `--sp-3` | `12px` | Entre campos de un formulario |
| `--sp-4` | `16px` | Padding de tarjeta chica, separación de filas |
| `--sp-6` | `24px` | Padding de tarjeta, separación de bloques |
| `--sp-8` | `32px` | Separación de secciones |
| `--sp-12` | `48px` | Márgenes de pantalla en laptop |
| `--sp-16` | `64px` | Aire de marca |

## Radios

| Token | Valor | Uso |
| --- | --- | --- |
| `--r-sm` | `12px` | Inputs, chips, badges |
| `--r-md` | `16px` | Tarjetas chicas, filas de plato |
| `--r-lg` | `24px` | Tarjetas, hojas, modales |
| `--r-pill` | `999px` | Botones, pestañas, contadores |

## Elevación

| Token | Valor | Uso |
| --- | --- | --- |
| `--edge` | `1px solid var(--line)` | Todo lo que se agrupa |
| `--lift` | `0 1px 0 rgba(26,22,19,.04), 0 8px 24px -16px rgba(26,22,19,.20)` | Solo hojas y avisos flotantes |

Nada tiene sombra por decoración. Una tarjeta se separa con borde; una hoja se separa con sombra porque tapa trabajo en curso.

## Movimiento

### Tokens

| Token | Valor | Uso |
| --- | --- | --- |
| `--d-fast` | `120ms` | Cambio de estado, press, check |
| `--d-base` | `200ms` | Aparición de fila, avance de tarjeta, hoja |
| `--d-slow` | `320ms` | Solo marca y transición de pantalla completa |
| `--ease-out` | `cubic-bezier(0.38, 0.49, 0, 1)` | Firma heredada de la referencia: entra rápido, frena largo |
| `--ease-snap` | `cubic-bezier(0.26, 1, 0, 1)` | Avisos y contadores que cambian de número |

### Los tres movimientos de operación

1. **La hoja sube.** Toda vista que se abre sobre el mapa de mesas (comanda, cobro, stock) sube desde el borde inferior en 200 ms con `--ease-out`. Es el único movimiento que ocupa pantalla completa.
2. **La tarjeta avanza una columna.** En cocina, una comanda que pasa de Pendiente a Preparando se desplaza lateralmente una columna y no rebota. El cambio de color llega 40 ms después del desplazamiento, no junto: así se lee que la tarjeta se movió, no que cambió de color.
3. **El aviso late una vez.** Cuando una comanda pasa a Listo, el aviso en el celular del mesero aparece con una sola pulsación de 600 ms y queda quieto. Late una vez, no en loop.

### Prohibido en operación

Parallax, scroll animado, blur de fondo, rebote elástico, animación en loop, transición de más de 320 ms, y cualquier animación que se dispare sola más de una vez por evento.

### Accesibilidad

Todo movimiento respeta `prefers-reduced-motion: reduce`: sin desplazamiento, sin pulsación, con cambio instantáneo de estado y el color aplicado igual. El producto no informa nada solo por movimiento.

## Notas de comanda

Una nota no es un estado. El estado dice cómo está un recurso (quedan cuatro, está agotado); la nota dice cómo se hace *este* plato. Por eso la nota no usa sello, ni píldora, ni fondo: el papel de la comanda no tiene etiquetas, tiene renglones.

### La nota cuelga de su línea

| Propiedad | Valor |
| --- | --- |
| Posición | Debajo del plato, sangría de 18 px, con la flecha `↳` a la izquierda |
| Tamaño y peso | `15px`, peso `600` |
| Color | `--ink`. Nunca gris: una instrucción no es un metadato |
| Varias modificaciones | Separadas por `·`, en la misma línea |
| Caja o fondo | Nunca |
| Abreviaturas | Prohibidas (`S/A`, `B/C`): son un idioma que solo existe acá |

### El riel: cómo se encuentran las notas sin leer

La dirección de anotación al pie tiene un riesgo conocido: compite en peso con el plato y es fácil de saltear. Se resuelve con un riel, no con más color.

| Severidad | Riel izquierdo de 2 px | Texto | Extra |
| --- | --- | --- | --- |
| **Preferencia** (bien cocido, sin ají, poco sal) | `--ink-faint` | `--ink` | Nada más |
| **Alergia** (sin maní) | `--danger` | `--danger` | Sello `alergia` recto, en danger |

El riel es el dispositivo de escaneo: el ojo encuentra las líneas que llevan nota sin leer ninguna. Solo la alergia puede ser ruidosa, porque es el único caso donde el costo del error es una persona enferma.

El sello de alergia va **recto**: la rotación de −3° significa "bloquea el recurso" y una alergia no bloquea stock. Si un plato tiene a la vez "quedan 4" y "sin maní", los dos tratamientos tienen que distinguirse a un metro.

### Elegir la nota en el celular

Casillas de 22 px con tilde, filas de 56 px, texto de 17 px. La alergia lleva su sello al final de la fila y la fila se tiñe de `--danger-soft`. **Nunca un chip en forma de píldora**: el selector no debe parecerse al estado del plato.

## Componentes

| Componente | Regla |
| --- | --- |
| `pill-action` | Altura mínima 56 px, radio píldora, un solo primario por pantalla, ubicado abajo. Primario = `--action`; secundario = `--action-soft`; destructivo = texto `--danger` sobre `--danger-soft` |
| `mesa-card` | Muestra número, monto y tiempo. El estado es el cuerpo de la tarjeta, no una etiqueta: borde `--line` si está libre, borde 2 px `--ink` si está ocupada, tinta plena invertida si está por cobrar. El único sello es el de platos listos, en la esquina |
| `dish-row` | Nombre y precio tabular. Disponible no lleva marca. Pocas porciones lleva sello de aviso con el número adentro (`quedan 4`). Agotado lleva sello bloqueante rotado y la fila apagada con el nombre tachado. Fila completa tocable, 64 px |
| `stepper` | Dos botones de 56 px y el número al medio en tabular. Nunca un input de texto para cantidades |
| `nota-comanda` | Anotación al pie del plato: flecha `↳`, 15 px, peso 600, tinta. Riel izquierdo por severidad. Sin caja, sin fondo, sin sello de estado |
| `nota-selector` | Fila de 56 px con casilla de 22 px y tilde. Alergia: sello al final y fila teñida. Nunca píldora |
| `comanda-card` | Mesa o #L, hora y líneas con cantidad. Las notas cuelgan de su línea según "Notas de comanda", con riel de severidad. Un solo botón para avanzar. Las notas no se ocultan ni se truncan |
| `insumo-row` | Nombre y stock en su unidad. Sobre el umbral no lleva marca. Bajo umbral: borde izquierdo `--warn` de 4 px y sello `bajo`. En cero: borde `--danger` y sello bloqueante `reponer` |
| `stamp` | Sello de estado. Ver "Cómo se dibuja el estado". Reemplaza a cualquier badge con fondo |
| `nivel` | Barra de 64 × 6 px con el número al lado. Solo porciones del día e insumos contra umbral |
| `cierre-summary` | Tres números en columna: esperado, contado, diferencia. La diferencia es el número más grande de la pantalla y lleva semáforo con palabra |
| `pin-pad` | Teclado de 4 dígitos, botones de 64 px, sin mostrar el PIN en claro. Se pide una vez por sesión de trabajo. Las dos teclas de acción van **solo con ícono**, sin texto: borrado (⌫) en `--danger` y tilde (✓) en `--ok`, íconos de 26 px centrados en el botón, con color **solo en el borde y en el trazo**, sin relleno. Llevan `aria-label` y `title` |
| `connection-banner` | Banda de 40 px, `--info` sobre suave, texto "Sin conexión · se guarda igual". Nunca un modal |

## Seis reglas duras

1. El estado se comunica con palabra, ícono y color, en ese orden; y la marca se gasta solo en la excepción: disponible, OK y libre no llevan nada.
2. La acción primaria es tinta. La identidad nunca acciona.
3. Nada de texto de operación por debajo de 17 px ni de área tocable por debajo de 56 px.
4. Los montos son tabulares y se alinean; ningún número se anima salvo el contador de disponibles.
5. Ningún movimiento pasa de 320 ms en operación, y ninguno se repite solo.
6. La nota no usa sello ni píldora: cuelga de su línea. Solo la alergia puede ser ruidosa.
