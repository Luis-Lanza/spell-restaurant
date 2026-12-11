import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { leerModo } from "../domain/sesion";

/**
 * La guarda de la caja: el PIN de la demo vive en `sessionStorage` y lo fija la
 * portada. Es una guarda del router, no seguridad real.
 */
export function RequiereCaja({ children }: { children: ReactNode }) {
  if (leerModo() !== "caja") return <Navigate to="/" replace />;
  return <>{children}</>;
}
