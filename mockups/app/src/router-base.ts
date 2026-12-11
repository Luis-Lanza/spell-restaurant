/**
 * Convierte la base de Vite (`import.meta.env.BASE_URL`) en el `basename` del
 * router: Pages sirve la demo bajo una subruta y Vite le deja barra final,
 * mientras que react-router espera `/` para la raíz y la subruta sin barra.
 */
export function basenameDeBase(base: string): string {
  const sinBarraFinal = base.replace(/\/+$/, "");
  return sinBarraFinal === "" ? "/" : sinBarraFinal;
}
