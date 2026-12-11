/**
 * Las notas de cocina: lo que se le pide a un plato, no cómo está un recurso.
 *
 * Decisión del humano: se eligen de este catálogo, sin campo de texto libre.
 * Se guardan en `Linea.nota` como el catálogo unido por ` · ` y en su orden,
 * así el dominio y la cocina (que dibuja `↳ nota`) no cambian.
 */
export const NOTAS = [
  "Sin ají",
  "Sin maní",
  "Bien cocido",
  "Sin cebolla",
  "Sin sal",
  "Para llevar",
] as const;

export type Nota = (typeof NOTAS)[number];

const SEPARADOR = " · ";

/**
 * Ordena las notas por el catálogo. Lo que no está en el catálogo (una nota
 * vieja, escrita a mano antes de que existieran los chips) se conserva al
 * final: la cocina la está leyendo y no se puede tirar.
 */
function ordenar(partes: readonly string[]): string[] {
  const unicas = partes.map((p) => p.trim()).filter(Boolean).filter((p, i, a) => a.indexOf(p) === i);
  const delCatalogo = NOTAS.filter((n) => unicas.includes(n));
  const sueltas = unicas.filter((p) => !(NOTAS as readonly string[]).includes(p));
  return [...delCatalogo, ...sueltas];
}

/** Las notas de una línea, ya en el orden del catálogo. */
export function notasDe(nota?: string): string[] {
  return ordenar((nota ?? "").split("·"));
}

/** El texto que se guarda en la línea, o nada si no quedó ninguna nota. */
export function textoNota(partes: readonly string[]): string | undefined {
  return ordenar(partes).join(SEPARADOR) || undefined;
}

/** Marca o desmarca una nota, conservando el resto y el orden del catálogo. */
export function alternarNota(nota: string | undefined, valor: string): string | undefined {
  const actuales = notasDe(nota);
  return textoNota(
    actuales.includes(valor) ? actuales.filter((n) => n !== valor) : [...actuales, valor],
  );
}
