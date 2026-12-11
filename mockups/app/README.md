# Demostración · el día del restaurante

Siete pantallas del sistema de operación de un restaurante de comida tradicional, funcionando sobre **un mismo día simulado**. No son capturas: lo que tocás en una pantalla cambia los datos de las demás.

El guion de la presentación —qué tocar, qué decir y qué preguntar en cada paso— está en [`../docs/demo.md`](../docs/demo.md).

## Correrla mientras la trabajás

```bash
npm install
npm run dev      # http://localhost:5173
```

## Presentarla

```bash
npm run present  # construye y sirve en http://localhost:4317
```

Arma el build estático y lo sirve con `vite preview` en un puerto fijo, con fallback de SPA: `/mesas` y `/caja/cierre` abren directo aunque recargues la página. Funciona sin internet.

## Reiniciar el día

Abajo a la derecha, fuera del artboard, está el chrome de la demo: no es parte del producto.

- **‹ Portada** vuelve a la portada desde cualquier pantalla; `Escape` hace lo mismo en el mapa, la cocina y la caja.
- **Reiniciar el día** pregunta primero y, si confirmás, deja el día como recién abierto: vuelven las cinco cuentas del seed y la venta queda la del día inicial.

El camino largo es el del producto: cerrá el día y tocá **Empezar un día nuevo**.

## Checks

```bash
npx vitest run   # las pruebas de las pantallas y del dominio
npx tsc -b       # typecheck
npm run lint     # oxlint
```

## Cómo está armada

Un solo día persistido en `localStorage` bajo `casa-chaqueno/dia-v1`, así la demo sobrevive un refresh. El reducer puro de `src/domain/reducer.ts` es el único que cambia ese día, y `Stage` escala cada artboard a su tamaño nativo para que las pantallas se vean como los mockups.
