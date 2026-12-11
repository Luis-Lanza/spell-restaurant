# La Casa del Chaqueño — boceto del sistema de operación de un restaurante

Prototipo clickeable del sistema de operación de un restaurante semi-informal de comida tradicional (Tarija / Yacuiba, Bolivia).

**No es un producto en producción**: no tiene backend, el día entero vive en el `localStorage` del navegador, y todos los nombres, cuentas y montos son ficticios.

## Demo en línea

**<https://luis-lanza.github.io/spell-restaurant/>**

No hace falta instalar nada: ahí corre el día completo de las siete pantallas, con el mismo día simulado que se comparte entre todas. La caja se abre con cualquier PIN de 4 dígitos.

El sitio se publica desde `main` con GitHub Actions (`.github/workflows/pages.yml`) en cada push.

## Qué se puede hacer en la demo

El día completo de un restaurante en siete pantallas:

1. **Portada** — el registro de marca y la caja, que se abre con PIN.
2. **Mapa de mesas** — el salón que ve el mesero, con las cuentas en el pase.
3. **Toma de comanda** — tres pasos: elegir platos, dejar notas para la cocina y enviar.
4. **Cocina** — la cola de comandas y el "Listo" que vuelve al salón.
5. **Cobro** — cómo paga la cuenta y liberar la mesa.
6. **Cierre de caja** — el cuadre contra la plata contada.
7. **Preparación del día** — la carta y los insumos, con sus umbrales.

No son capturas: todo corre sobre un mismo día simulado, así que lo que se toca en una pantalla cambia los datos de las demás.

## Cómo correrla

```bash
cd mockups/app
npm install
npm run dev      # desarrollo · http://localhost:5173
npm run present  # build estático en http://localhost:4317, con fallback de SPA
```

## Qué hay en cada carpeta

- `mockups/app` — la demo: React + Vite + TypeScript.
- `mockups/design` — el sistema de diseño y los siete mockups HTML que la demo implementa.
- `mockups/docs` — el PRD operativo y el guion de la presentación.
- `mockups/odd` — las fichas de trabajo y sus decisiones.

Los mockups son la fuente visual: la app los implementa, no los reinterpreta.

## Checks

```bash
cd mockups/app
npx vitest run
npx tsc -b
npm run lint
```
