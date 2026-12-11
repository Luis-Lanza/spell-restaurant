import { describe, expect, it } from "vitest";
import { alternarNota, notasDe, textoNota } from "./notas";
import { reducir } from "./reducer";
import { seedDia } from "./seed";
import { estadoPlato, quedan, totalCuenta, type Dia } from "./types";

const correr = (dia: Dia, ...acciones: Parameters<typeof reducir>[1][]) =>
  acciones.reduce((d, a) => reducir(d, a), dia);

describe("la comanda", () => {
  it("suma un plato y lo quita al volver a cero", () => {
    const d = correr(
      seedDia(),
      { tipo: "ponerCantidad", cuentaId: "m4", platoId: "saice", cantidad: 2 },
    );
    const m4 = d.cuentas.find((c) => c.id === "m4")!;
    expect(m4.lineas.find((l) => l.platoId === "saice")?.cantidad).toBe(2);
    expect(totalCuenta(m4)).toBe(75 + 30 + 60);

    const vacia = correr(d, { tipo: "ponerCantidad", cuentaId: "m4", platoId: "saice", cantidad: 0 });
    expect(vacia.cuentas.find((c) => c.id === "m4")!.lineas.some((l) => l.platoId === "saice")).toBe(false);
  });

  it("sumar un plato ya enviado crea una línea nueva, no toca la que cocinó", () => {
    const d = correr(seedDia(), { tipo: "ponerCantidad", cuentaId: "m4", platoId: "chancho-cruz", cantidad: 1 });
    const m4 = d.cuentas.find((c) => c.id === "m4")!;
    const lineas = m4.lineas.filter((l) => l.platoId === "chancho-cruz");
    expect(lineas).toHaveLength(2);
    const enviada = lineas.find((l) => l.enviada)!;
    expect(enviada.cantidad).toBe(2);
    const nueva = lineas.find((l) => !l.enviada)!;
    expect(nueva.cantidad).toBe(1);
  });

  it("la cantidad se edita en una línea con nota: la nota no la vuelve intocable", () => {
    const base = correr(seedDia(), { tipo: "ponerCantidad", cuentaId: "m4", platoId: "saice", cantidad: 1 });
    const saice = (d: Dia) =>
      d.cuentas.find((c) => c.id === "m4")!.lineas.filter((l) => l.platoId === "saice");
    const conNota = correr(base, {
      tipo: "ponerNota",
      cuentaId: "m4",
      lineaId: saice(base)[0].id,
      nota: "Sin maní · Bien cocido",
    });

    const sumada = correr(conNota, {
      tipo: "ponerCantidad",
      cuentaId: "m4",
      platoId: "saice",
      cantidad: 3,
    });

    expect(saice(sumada)).toHaveLength(1);
    expect(saice(sumada)[0]).toMatchObject({
      cantidad: 3,
      nota: "Sin maní · Bien cocido",
      enviada: false,
    });
  });

  it("lo nuevo no llega a cocina hasta que se envía", () => {
    const d = correr(
      seedDia(),
      { tipo: "ponerCantidad", cuentaId: "m3", platoId: "chairo", cantidad: 1 },
    );
    const nueva = d.cuentas.find((c) => c.id === "m3")!.lineas.find((l) => l.platoId === "chairo")!;
    expect(nueva.enviada).toBe(false);

    const enviada = correr(d, { tipo: "enviar", cuentaId: "m3" });
    expect(
      enviada.cuentas.find((c) => c.id === "m3")!.lineas.find((l) => l.platoId === "chairo")!.enviada,
    ).toBe(true);
  });
});

describe("el catálogo de notas", () => {
  it("guarda las notas en el orden del catálogo, unidas por ·", () => {
    expect(textoNota(["Bien cocido", "Sin maní"])).toBe("Sin maní · Bien cocido");
    expect(alternarNota("Bien cocido", "Sin ají")).toBe("Sin ají · Bien cocido");
    expect(alternarNota("Sin maní · Sin sal", "Sin maní")).toBe("Sin sal");
    expect(alternarNota("Sin sal", "Sin sal")).toBeUndefined();
  });

  it("no tira la nota vieja escrita a mano: la cocina ya la está leyendo", () => {
    expect(notasDe("sin cebolla")).toEqual(["sin cebolla"]);
    expect(alternarNota("sin cebolla", "Sin maní")).toBe("Sin maní · sin cebolla");
  });
});

describe("la cocina", () => {
  it("tilde un plato y lo destilda", () => {
    const base = seedDia();
    const linea = base.cuentas.find((c) => c.id === "m3")!.lineas[0];

    const listo = correr(base, { tipo: "marcarLinea", lineaId: linea.id, estado: "listo" });
    const l = listo.cuentas.find((c) => c.id === "m3")!.lineas[0];
    expect(l.estado).toBe("listo");

    const vuelve = correr(listo, { tipo: "marcarLinea", lineaId: linea.id, estado: "pendiente" });
    expect(vuelve.cuentas.find((c) => c.id === "m3")!.lineas[0].estado).toBe("pendiente");
  });

  it("no deja destildar un plato entregado", () => {
    const base = seedDia();
    const entregada = base.cuentas.find((c) => c.id === "m6")!.lineas[0];
    expect(entregada.estado).toBe("entregado");

    const intento = correr(base, { tipo: "marcarLinea", lineaId: entregada.id, estado: "pendiente" });
    expect(intento.cuentas.find((c) => c.id === "m6")!.lineas[0].estado).toBe("entregado");
  });

  it("Ya los llevé entrega solo lo que estaba listo", () => {
    const d = correr(seedDia(), { tipo: "entregarListos", cuentaId: "m4" });
    const m4 = d.cuentas.find((c) => c.id === "m4")!;
    expect(m4.lineas.every((l) => l.estado === "entregado")).toBe(true);
  });
});

describe("el cobro", () => {
  it("saca la cuenta, registra el pago y suma las ventas del día", () => {
    const base = seedDia();
    const total = totalCuenta(base.cuentas.find((c) => c.id === "m6")!);
    const chanchoAntes = base.platos.find((p) => p.id === "picante-mixto")!.vendidas;

    const d = correr(base, {
      tipo: "cobrar",
      cuentaId: "m6",
      medio: "efectivo",
      efectivo: 400,
      qr: 0,
      vuelto: 400 - total,
    });

    expect(d.cuentas.some((c) => c.id === "m6")).toBe(false);
    expect(d.pagos.at(-1)?.total).toBe(total);
    expect(d.pagos.at(-1)?.ref).toBe("Mesa 6");
    expect(d.platos.find((p) => p.id === "picante-mixto")!.vendidas).toBe(chanchoAntes + 3);
  });

  it("libera la mesa de verdad: se puede volver a abrir en cero", () => {
    const cobrada = correr(seedDia(), {
      tipo: "cobrar",
      cuentaId: "m3",
      medio: "qr",
      efectivo: 0,
      qr: 210,
      vuelto: 0,
    });
    const reabierta = correr(cobrada, { tipo: "abrirCuenta", mesa: 3 });
    const m3 = reabierta.cuentas.find((c) => c.id === "m3")!;
    expect(m3.lineas).toHaveLength(0);
    expect(totalCuenta(m3)).toBe(0);
  });

  it("un fiado no toca la caja pero sí cuenta como vendido", () => {
    const base = seedDia();
    const saice = base.platos.find((p) => p.id === "saice")!.vendidas;
    const total = totalCuenta(base.cuentas.find((c) => c.id === "m3")!);
    const d = correr(base, { tipo: "fiar", cuentaId: "m3", nombre: "Doña Rosa" });

    expect(d.fiados.at(-1)).toMatchObject({ nombre: "Doña Rosa", monto: total });
    expect(d.pagos).toHaveLength(base.pagos.length);
    expect(d.platos.find((p) => p.id === "saice")!.vendidas).toBe(saice + 3);
  });
});

describe("la carta", () => {
  it("no borra un plato que se vendió", () => {
    const d = correr(seedDia(), { tipo: "borrarPlato", platoId: "chancho-cruz" });
    expect(d.platos.some((p) => p.id === "chancho-cruz")).toBe(true);
  });

  it("borra un plato que nunca se vendió", () => {
    const d = correr(seedDia(), { tipo: "borrarPlato", platoId: "pique" });
    expect(d.platos.some((p) => p.id === "pique")).toBe(false);
  });

  it("archivar lo saca de la venta sin perder sus ventas", () => {
    const d = correr(seedDia(), { tipo: "archivarPlato", platoId: "chancho-cruz", activo: false });
    const p = d.platos.find((x) => x.id === "chancho-cruz")!;
    expect(p.activo).toBe(false);
    expect(p.vendidas).toBe(36);
  });
});

describe("la tanda", () => {
  const plato = (d: Dia, id: string) => d.platos.find((p) => p.id === id)!;

  it("en un plato sin límite, la tanda deja esas porciones nuevas y no lo agota", () => {
    // La milanesa va sin límite y ya lleva 9 vendidas del día.
    const base = seedDia();
    expect(plato(base, "milanesa")).toMatchObject({ inicial: 0, vendidas: 9, merma: 0 });

    const d = correr(base, { tipo: "tanda", platoId: "milanesa", cantidad: 5 });
    const p = plato(d, "milanesa");

    expect(quedan(p)).toBe(5);
    expect(estadoPlato(p)).not.toBe("agotado");
    // Las 5 nuevas se suman a lo que ya se vendió, no lo pisotean.
    expect(p.inicial).toBe(14);
    expect(p.vendidas).toBe(9);
    expect(p.merma).toBe(0);
  });

  it("en un plato sin límite sin ventas, la tanda arranca el conteo en esas porciones", () => {
    const d = correr(seedDia(), { tipo: "tanda", platoId: "pique", cantidad: 3 });
    const p = plato(d, "pique");

    expect(p.inicial).toBe(3);
    expect(quedan(p)).toBe(3);
    expect(estadoPlato(p)).toBe("ok");
  });

  it("en un plato que ya se cuenta, la tanda sigue sumando al inicial", () => {
    // La sopa va 30 · 24 vendidas · 2 de merma: quedan 4.
    const d = correr(seedDia(), { tipo: "tanda", platoId: "sopa-mani", cantidad: 5 });
    const p = plato(d, "sopa-mani");

    expect(p.inicial).toBe(35);
    expect(p.vendidas).toBe(24);
    expect(p.merma).toBe(2);
    expect(quedan(p)).toBe(9);
  });
});

describe("el cierre", () => {
  it("el conteo de insumos deja el stock final y lo deja para mañana", () => {
    const d = correr(seedDia(), {
      tipo: "guardarConteo",
      items: [
        { insumoId: "hielo", habia: 2, queda: 0.5 },
        { insumoId: "gas", habia: 0.25, queda: 0 },
      ],
    });
    expect(d.insumos.find((i) => i.id === "hielo")!.queda).toBe(0.5);
    expect(d.insumos.find((i) => i.id === "gas")!.queda).toBe(0);
    expect(d.conteo?.items).toHaveLength(2);
  });

  it("cerrar guarda el contado y la nota", () => {
    const d = correr(seedDia(), { tipo: "cerrarDia", contado: 2580, nota: "faltó el vuelto de mesa 8" });
    expect(d.cerrado).toMatchObject({ contado: 2580, nota: "faltó el vuelto de mesa 8" });
  });
});

describe("reiniciar", () => {
  it("vuelve el día al estado inicial", () => {
    const sucio = correr(
      seedDia(),
      { tipo: "cobrar", cuentaId: "m4", medio: "qr", efectivo: 0, qr: 195, vuelto: 0 },
      { tipo: "reiniciar" },
    );
    expect(sucio.cuentas).toHaveLength(5);
    expect(sucio.pagos).toHaveLength(5);
  });
});
