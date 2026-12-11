import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  type ReactNode,
} from "react";
import { seedDia } from "./seed";
import { reducir, type Accion } from "./reducer";
import type { Dia } from "./types";

export type { Accion };

const CLAVE = "casa-chaqueno/dia-v1";

function cargar(): Dia {
  try {
    const crudo = localStorage.getItem(CLAVE);
    if (crudo) {
      const dia = JSON.parse(crudo) as Dia;
      if (dia && dia.version === 1 && Array.isArray(dia.cuentas)) return dia;
    }
  } catch {
    /* si el guardado quedó roto, se empieza el día de nuevo */
  }
  return seedDia();
}

type Tienda = { dia: Dia; despachar: (a: Accion) => void };

const Ctx = createContext<Tienda | null>(null);

export function DiaProvider({ children }: { children: ReactNode }) {
  const [dia, despachar] = useReducer(reducir, undefined, cargar);

  useEffect(() => {
    try {
      localStorage.setItem(CLAVE, JSON.stringify(dia));
    } catch {
      /* sin almacenamiento la demo sigue viviendo en memoria */
    }
  }, [dia]);

  const valor = useMemo(() => ({ dia, despachar }), [dia]);
  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}

export function useDia(): Tienda {
  const t = useContext(Ctx);
  if (!t) throw new Error("useDia necesita estar dentro de <DiaProvider>");
  return t;
}
