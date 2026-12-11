import type { Cuenta, Dia, Insumo, Linea, Plato } from "./types";

/** El día arranca cuando se abre la demo: así los tiempos de cada mesa son creíbles. */
const T0 = Date.now();

const min = (n: number) => T0 - n * 60_000;

let n = 0;
export function nuevoId(prefijo = "id"): string {
  n += 1;
  return `${prefijo}-${Date.now().toString(36)}-${n}`;
}

function plato(
  id: string,
  nombre: string,
  precio: number,
  seccion: string,
  dia: { inicial: number; vendidas: number; merma: number; umbral: number },
): Plato {
  return { id, nombre, precio, seccion, activo: true, ...dia };
}

const sinDia = { inicial: 0, vendidas: 0, merma: 0, umbral: 0 };

const PLATOS: Plato[] = [
  plato("sopa-mani", "Sopa de maní", 25, "Sopas", { inicial: 30, vendidas: 24, merma: 2, umbral: 5 }),
  plato("chancho-cruz", "Chancho a la cruz", 45, "Típicos", { inicial: 40, vendidas: 36, merma: 0, umbral: 4 }),
  plato("picante-mixto", "Picante mixto", 38, "Sopas", { inicial: 20, vendidas: 20, merma: 0, umbral: 3 }),
  plato("saice", "Saice", 30, "Típicos", { inicial: 25, vendidas: 21, merma: 1, umbral: 3 }),
  // Los dos van sin límite: ningún mockup cuenta sus porciones (05-cierre.html:252-259),
  // así el sello QUEDAN vuelve a ser la excepción del día y no ruido en la carta.
  plato("chicharron", "Chicharrón de chancho", 40, "Típicos", { inicial: 0, vendidas: 12, merma: 0, umbral: 0 }),
  plato("milanesa", "Milanesa con papas", 35, "Típicos", { inicial: 0, vendidas: 9, merma: 0, umbral: 0 }),
  plato("pique", "Pique macho", 55, "Típicos", sinDia),
  plato("silpancho", "Silpancho", 38, "Típicos", sinDia),
  plato("arroz-pollo", "Arroz con pollo", 32, "Típicos", sinDia),
  plato("chairo", "Chairo", 22, "Sopas", sinDia),
  plato("locro", "Locro de gallina", 24, "Sopas", sinDia),
  plato("coca", "Coca-Cola 2 L", 15, "Bebidas", sinDia),
  plato("fanta", "Fanta 2 L", 15, "Bebidas", sinDia),
  plato("agua", "Agua 500 ml", 5, "Bebidas", sinDia),
  plato("cerveza", "Cerveza", 25, "Bebidas", sinDia),
  plato("papas", "Papas fritas", 12, "Extras", sinDia),
  plato("ensalada", "Ensalada", 10, "Extras", sinDia),
  plato("llajua", "Llajua extra", 3, "Extras", sinDia),
];

const INSUMOS: Insumo[] = [
  { id: "hielo", nombre: "Hielo", unidad: "kg", precio: 3, queda: 2, umbral: 5, cuentaAlCierre: true },
  { id: "gas", nombre: "Gas", unidad: "garrafa", precio: 35, queda: 0.25, umbral: 1, cuentaAlCierre: true },
  { id: "aceite", nombre: "Aceite", unidad: "L", precio: 15, queda: 3, umbral: 4, cuentaAlCierre: true },
  { id: "carbon", nombre: "Carbón", unidad: "kg", precio: 8, queda: 8, umbral: 5, cuentaAlCierre: true },
  { id: "pan", nombre: "Pan", unidad: "unidades", precio: 0.5, queda: 20, umbral: 10, cuentaAlCierre: false },
];

function linea(
  platoId: string,
  cantidad: number,
  opts: { estado?: Linea["estado"]; nota?: string; haceMin?: number } = {},
): Linea {
  const p = PLATOS.find((x) => x.id === platoId)!;
  return {
    id: nuevoId("ln"),
    platoId: p.id,
    nombre: p.nombre,
    precio: p.precio,
    cantidad,
    nota: opts.nota,
    estado: opts.estado ?? "pendiente",
    enviada: true,
    pedidaEn: min(opts.haceMin ?? 10),
  };
}

const CUENTAS: Cuenta[] = [
  {
    id: "m4",
    tipo: "mesa",
    ref: "Mesa 4",
    numero: 4,
    mesero: "Ana",
    abiertaEn: min(32),
    pidioCuenta: false,
    lineas: [linea("chancho-cruz", 2, { estado: "listo", haceMin: 32 }), linea("coca", 1, { estado: "listo", haceMin: 30 })],
  },
  {
    id: "m6",
    tipo: "mesa",
    ref: "Mesa 6",
    numero: 6,
    mesero: "Ana",
    abiertaEn: min(51),
    pidioCuenta: true,
    lineas: [
      linea("picante-mixto", 3, { estado: "entregado", haceMin: 51 }),
      linea("sopa-mani", 2, { estado: "entregado", nota: "sin maní", haceMin: 50 }),
      linea("fanta", 2, { estado: "entregado", haceMin: 48 }),
      linea("ensalada", 3, { estado: "listo", haceMin: 20 }),
    ],
  },
  {
    id: "m3",
    tipo: "mesa",
    ref: "Mesa 3",
    numero: 3,
    mesero: "Luis",
    abiertaEn: min(14),
    pidioCuenta: false,
    lineas: [linea("saice", 3, { estado: "pendiente", haceMin: 14 }), linea("sopa-mani", 2, { estado: "pendiente", haceMin: 14 })],
  },
  {
    id: "l1",
    tipo: "llevar",
    ref: "#L1",
    nombre: "Rubén",
    mesero: "Ana",
    abiertaEn: min(9),
    pidioCuenta: false,
    lineas: [linea("silpancho", 1, { estado: "pendiente", haceMin: 9 })],
  },
  {
    id: "l2",
    tipo: "llevar",
    ref: "#L2",
    nombre: "Doña Elsa",
    mesero: "Luis",
    abiertaEn: min(4),
    pidioCuenta: false,
    lineas: [linea("pique", 1, { estado: "pendiente", nota: "bien cocido", haceMin: 4 })],
  },
];

export function seedDia(): Dia {
  return {
    version: 1,
    abiertoEn: T0,
    cambioInicial: 300,
    cuentas: JSON.parse(JSON.stringify(CUENTAS)) as Cuenta[],
    platos: JSON.parse(JSON.stringify(PLATOS)) as Plato[],
    insumos: JSON.parse(JSON.stringify(INSUMOS)) as Insumo[],
    secciones: ["Típicos", "Sopas", "Bebidas", "Extras"],
    unidades: ["kg", "L", "unidades", "garrafa"],
    pagos: [
      { id: nuevoId("pg"), cuentaId: "m1", ref: "Mesa 1", total: 480, medio: "efectivo", efectivo: 480, qr: 0, vuelto: 0, cobradoEn: min(120) },
      { id: nuevoId("pg"), cuentaId: "m2", ref: "Mesa 2", total: 620, medio: "qr", efectivo: 0, qr: 620, vuelto: 0, cobradoEn: min(95) },
      { id: nuevoId("pg"), cuentaId: "m5", ref: "Mesa 5", total: 380, medio: "mixto", efectivo: 200, qr: 180, vuelto: 0, cobradoEn: min(70) },
      { id: nuevoId("pg"), cuentaId: "m7", ref: "Mesa 7", total: 760, medio: "efectivo", efectivo: 800, qr: 0, vuelto: 40, cobradoEn: min(40) },
      { id: nuevoId("pg"), cuentaId: "m8", ref: "Mesa 8", total: 300, medio: "qr", efectivo: 0, qr: 300, vuelto: 0, cobradoEn: min(25) },
    ],
    fiados: [
      { id: nuevoId("fi"), ref: "Mesa 8", nombre: "Doña Rosa", monto: 120, fecha: min(150) },
      { id: nuevoId("fi"), ref: "#L3", nombre: "Rubén (el del taller)", monto: 120, fecha: min(140) },
    ],
    gastos: [
      { id: nuevoId("ga"), monto: 60, motivo: "Hielo", origen: "caja", fecha: min(180) },
      { id: nuevoId("ga"), monto: 120, motivo: "Refrescos", origen: "caja", fecha: min(160) },
      { id: nuevoId("ga"), monto: 45, motivo: "Carbón", origen: "bolsillo", fecha: min(130) },
    ],
    conteo: null,
    cerrado: null,
  };
}

export const HORA_DIA = T0;
