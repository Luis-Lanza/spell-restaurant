import { nuevoId, seedDia } from "./seed";
import type {
  ConteoInsumo,
  Cuenta,
  Dia,
  EstadoLinea,
  Gasto,
  Insumo,
  Linea,
  Plato,
} from "./types";

export type Accion =
  | { tipo: "abrirCuenta"; mesa?: number; nombre?: string }
  | { tipo: "descartarCuenta"; cuentaId: string }
  | { tipo: "ponerCantidad"; cuentaId: string; platoId: string; cantidad: number }
  | { tipo: "ponerNota"; cuentaId: string; lineaId: string; nota: string }
  | { tipo: "enviar"; cuentaId: string }
  | { tipo: "marcarLinea"; lineaId: string; estado: EstadoLinea }
  | { tipo: "entregarListos"; cuentaId: string }
  | { tipo: "pedirCuenta"; cuentaId: string; pedir: boolean }
  | { tipo: "cobrar"; cuentaId: string; medio: "efectivo" | "qr" | "mixto"; efectivo: number; qr: number; vuelto: number }
  | { tipo: "fiar"; cuentaId: string; nombre: string }
  | { tipo: "gasto"; gasto: Omit<Gasto, "id" | "fecha"> }
  | { tipo: "guardarConteo"; items: ConteoInsumo[] }
  | { tipo: "cerrarDia"; contado: number; nota?: string }
  | { tipo: "tanda"; platoId: string; cantidad: number; merma?: number }
  | { tipo: "guardarPlato"; plato: Plato }
  | { tipo: "archivarPlato"; platoId: string; activo: boolean }
  | { tipo: "borrarPlato"; platoId: string }
  | { tipo: "guardarInsumo"; insumo: Insumo }
  | { tipo: "borrarInsumo"; insumoId: string }
  | { tipo: "compra"; insumoId: string; cantidad: number }
  | { tipo: "agregarSeccion"; nombre: string }
  | { tipo: "quitarSeccion"; nombre: string }
  | { tipo: "agregarUnidad"; nombre: string }
  | { tipo: "quitarUnidad"; nombre: string }
  | { tipo: "reiniciar" };

function conCuenta(dia: Dia, cuentaId: string, fn: (c: Cuenta) => Cuenta): Dia {
  return { ...dia, cuentas: dia.cuentas.map((c) => (c.id === cuentaId ? fn(c) : c)) };
}

function conLinea(cuenta: Cuenta, lineaId: string, fn: (l: Linea) => Linea): Cuenta {
  return { ...cuenta, lineas: cuenta.lineas.map((l) => (l.id === lineaId ? fn(l) : l)) };
}

/** El número que le toca a la próxima cuenta para llevar. */
export function proximaLlevar(dia: Dia): number {
  const numeros = dia.cuentas
    .filter((c) => c.tipo === "llevar")
    .map((c) => Number(c.ref.replace("#L", "")) || 0);
  return Math.max(0, ...numeros) + 1;
}

/** Marca las ventas de una cuenta en los contadores de la carta. */
function sumarVentas(platos: Plato[], cuenta: Cuenta): Plato[] {
  return platos.map((p) => {
    const n = cuenta.lineas.filter((l) => l.platoId === p.id).reduce((s, l) => s + l.cantidad, 0);
    return n > 0 ? { ...p, vendidas: p.vendidas + n } : p;
  });
}

export function reducir(dia: Dia, a: Accion): Dia {
  switch (a.tipo) {
    case "abrirCuenta": {
      const esMesa = a.mesa !== undefined;
      const numeroLlevar = proximaLlevar(dia);
      const cuenta: Cuenta = {
        id: esMesa ? `m${a.mesa}` : `llevar-${numeroLlevar}`,
        tipo: esMesa ? "mesa" : "llevar",
        ref: esMesa ? `Mesa ${a.mesa}` : `#L${numeroLlevar}`,
        numero: a.mesa,
        nombre: a.nombre,
        mesero: "Ana",
        abiertaEn: Date.now(),
        pidioCuenta: false,
        lineas: [],
      };
      return { ...dia, cuentas: [...dia.cuentas, cuenta] };
    }

    case "descartarCuenta":
      return { ...dia, cuentas: dia.cuentas.filter((c) => c.id !== a.cuentaId) };

    case "ponerCantidad":
      return conCuenta(dia, a.cuentaId, (c) => {
        // Solo se edita lo que todavía no salió: sumar a una línea enviada
        // sería cocinar sin avisarle a la cocina. La nota no la vuelve
        // intocable: la cantidad y las notas son la misma línea, y editar la
        // cantidad después de anotar es lo normal (el stepper de la revisión).
        const existente = c.lineas.find((l) => l.platoId === a.platoId && !l.enviada);
        if (existente) {
          if (a.cantidad <= 0) {
            return { ...c, lineas: c.lineas.filter((l) => l.id !== existente.id) };
          }
          return conLinea(c, existente.id, (l) => ({ ...l, cantidad: a.cantidad }));
        }
        if (a.cantidad <= 0) return c;
        const plato = dia.platos.find((p) => p.id === a.platoId);
        if (!plato) return c;
        const linea: Linea = {
          id: nuevoId("ln"),
          platoId: plato.id,
          nombre: plato.nombre,
          precio: plato.precio,
          cantidad: a.cantidad,
          estado: "pendiente",
          enviada: false,
          pedidaEn: Date.now(),
        };
        return { ...c, lineas: [...c.lineas, linea] };
      });

    case "ponerNota":
      return conCuenta(dia, a.cuentaId, (c) =>
        conLinea(c, a.lineaId, (l) => ({ ...l, nota: a.nota.trim() || undefined, enviada: false })),
      );

    case "enviar":
      return conCuenta(dia, a.cuentaId, (c) => ({
        ...c,
        lineas: c.lineas.map((l) => (l.enviada ? l : { ...l, enviada: true, pedidaEn: Date.now() })),
      }));

    case "marcarLinea": {
      const cuenta = dia.cuentas.find((c) => c.lineas.some((l) => l.id === a.lineaId));
      if (!cuenta) return dia;
      return conCuenta(dia, cuenta.id, (c) =>
        conLinea(c, a.lineaId, (l) =>
          // Entregado es terminal para cocina: reabrirlo es resucitar un plato.
          l.estado === "entregado" ? l : { ...l, estado: a.estado },
        ),
      );
    }

    case "entregarListos":
      return conCuenta(dia, a.cuentaId, (c) => ({
        ...c,
        lineas: c.lineas.map((l) => (l.estado === "listo" ? { ...l, estado: "entregado" } : l)),
      }));

    case "pedirCuenta":
      return conCuenta(dia, a.cuentaId, (c) => ({ ...c, pidioCuenta: a.pedir }));

    case "cobrar": {
      const cuenta = dia.cuentas.find((c) => c.id === a.cuentaId);
      if (!cuenta) return dia;
      const total = cuenta.lineas.reduce((s, l) => s + l.precio * l.cantidad, 0);
      return {
        ...dia,
        cuentas: dia.cuentas.filter((c) => c.id !== a.cuentaId),
        platos: sumarVentas(dia.platos, cuenta),
        pagos: [
          ...dia.pagos,
          {
            id: nuevoId("pg"),
            cuentaId: cuenta.id,
            ref: cuenta.ref,
            total,
            medio: a.medio,
            efectivo: a.efectivo,
            qr: a.qr,
            vuelto: a.vuelto,
            cobradoEn: Date.now(),
          },
        ],
      };
    }

    case "fiar": {
      const cuenta = dia.cuentas.find((c) => c.id === a.cuentaId);
      if (!cuenta) return dia;
      const total = cuenta.lineas.reduce((s, l) => s + l.precio * l.cantidad, 0);
      return {
        ...dia,
        cuentas: dia.cuentas.filter((c) => c.id !== a.cuentaId),
        platos: sumarVentas(dia.platos, cuenta),
        fiados: [
          ...dia.fiados,
          { id: nuevoId("fi"), ref: cuenta.ref, nombre: a.nombre.trim(), monto: total, fecha: Date.now() },
        ],
      };
    }

    case "gasto":
      return { ...dia, gastos: [...dia.gastos, { ...a.gasto, id: nuevoId("ga"), fecha: Date.now() }] };

    case "guardarConteo": {
      const insumos = dia.insumos.map((i) => {
        const c = a.items.find((x) => x.insumoId === i.id);
        return c ? { ...i, queda: c.queda } : i;
      });
      return { ...dia, insumos, conteo: { at: Date.now(), items: a.items } };
    }

    case "cerrarDia":
      return { ...dia, cerrado: { at: Date.now(), contado: a.contado, nota: a.nota } };

    case "tanda":
      return {
        ...dia,
        platos: dia.platos.map((p) =>
          p.id === a.platoId
            ? {
                ...p,
                // Sin límite (inicial 0) el plato no se contaba: la tanda lo
                // pone a contar, y las porciones que quedan son las que
                // entraron recién, no menos lo ya vendido (quedan = inicial −
                // vendidas − merma).
                inicial: p.inicial > 0 ? p.inicial + a.cantidad : p.vendidas + p.merma + a.cantidad,
                merma: p.merma + (a.merma ?? 0),
              }
            : p,
        ),
      };

    case "guardarPlato": {
      const existe = dia.platos.some((p) => p.id === a.plato.id);
      return {
        ...dia,
        platos: existe ? dia.platos.map((p) => (p.id === a.plato.id ? a.plato : p)) : [...dia.platos, a.plato],
        secciones: dia.secciones.includes(a.plato.seccion)
          ? dia.secciones
          : [...dia.secciones, a.plato.seccion],
      };
    }

    case "archivarPlato":
      return {
        ...dia,
        platos: dia.platos.map((p) => (p.id === a.platoId ? { ...p, activo: a.activo } : p)),
      };

    case "borrarPlato":
      // Solo se borra lo que nunca se vendió: sus ventas son parte del cierre.
      return {
        ...dia,
        platos: dia.platos.filter((p) => !(p.id === a.platoId && p.vendidas === 0)),
      };

    case "guardarInsumo": {
      const existe = dia.insumos.some((i) => i.id === a.insumo.id);
      return {
        ...dia,
        insumos: existe
          ? dia.insumos.map((i) => (i.id === a.insumo.id ? a.insumo : i))
          : [...dia.insumos, a.insumo],
        unidades: dia.unidades.includes(a.insumo.unidad)
          ? dia.unidades
          : [...dia.unidades, a.insumo.unidad],
      };
    }

    case "borrarInsumo":
      return { ...dia, insumos: dia.insumos.filter((i) => i.id !== a.insumoId) };

    case "compra":
      return {
        ...dia,
        insumos: dia.insumos.map((i) =>
          i.id === a.insumoId ? { ...i, queda: Math.round((i.queda + a.cantidad) * 100) / 100 } : i,
        ),
      };

    case "agregarSeccion":
      return dia.secciones.includes(a.nombre)
        ? dia
        : { ...dia, secciones: [...dia.secciones, a.nombre] };

    case "quitarSeccion":
      return {
        ...dia,
        secciones: dia.secciones.filter((s) => s !== a.nombre),
      };

    case "agregarUnidad":
      return dia.unidades.includes(a.nombre) ? dia : { ...dia, unidades: [...dia.unidades, a.nombre] };

    case "quitarUnidad":
      return { ...dia, unidades: dia.unidades.filter((u) => u !== a.nombre) };

    case "reiniciar":
      return seedDia();

    default:
      return dia;
  }
}
