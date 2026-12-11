/**
 * Todo movimiento de la demo pasa por acá.
 *
 * Usa la Web Animations API del navegador. Nunca una librería: el sistema
 * prohíbe sumar peso de runtime para animar cuatro cosas.
 */
export const EASE = "cubic-bezier(.38,.49,0,1)";

export function sinMovimiento(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export function animar(
  el: Element | null,
  fotogramas: Keyframe[],
  opciones: KeyframeAnimationOptions,
): void {
  if (!el) return;
  const animable = el as Element & { animate?: Element["animate"] };
  if (typeof animable.animate !== "function") return;
  if (sinMovimiento()) return;
  animable.animate(fotogramas, opciones);
}
