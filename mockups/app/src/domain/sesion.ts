const CLAVE = "casa-chaqueno/modo";

export type Modo = "cocina" | "caja";

export function leerModo(): Modo | null {
  const m = sessionStorage.getItem(CLAVE);
  return m === "cocina" || m === "caja" ? m : null;
}

export function fijarModo(modo: Modo | null): void {
  if (modo) sessionStorage.setItem(CLAVE, modo);
  else sessionStorage.removeItem(CLAVE);
}
