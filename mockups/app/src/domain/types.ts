/** Modelo del día del restaurante. Todo lo que se muestra sale de acá. */

export type Seccion = string;
export type Unidad = string;

export type Plato = {
  id: string;
  nombre: string;
  precio: number;
  seccion: Seccion;
  /** false = «Ya no se hace»: no se ofrece, pero sus ventas siguen en el cierre. */
  activo: boolean;
  /** Porciones cargadas a la mañana. 0 = sin límite. */
  inicial: number;
  vendidas: number;
  merma: number;
  /** Aviso de «bajo» cuando quedan estos o menos. */
  umbral: number;
};

export type Insumo = {
  id: string;
  nombre: string;
  unidad: Unidad;
  /** Costo por unidad. */
  precio: number;
  queda: number;
  umbral: number;
  /** Solo estos se piden en el conteo del cierre. */
  cuentaAlCierre: boolean;
};

export type EstadoLinea = "pendiente" | "listo" | "entregado";

export type Linea = {
  id: string;
  platoId: string;
  nombre: string;
  precio: number;
  cantidad: number;
  nota?: string;
  estado: EstadoLinea;
  /** Ya salió a cocina. Antes de eso la cocina no la ve. */
  enviada: boolean;
  pedidaEn: number;
};

export type Cuenta = {
  id: string;
  tipo: "mesa" | "llevar";
  /** «Mesa 4» o «#L1». */
  ref: string;
  numero?: number;
  nombre?: string;
  mesero?: string;
  abiertaEn: number;
  pidioCuenta: boolean;
  lineas: Linea[];
};

export type Pago = {
  id: string;
  cuentaId: string;
  ref: string;
  total: number;
  medio: "efectivo" | "qr" | "mixto";
  efectivo: number;
  qr: number;
  vuelto: number;
  cobradoEn: number;
};

export type Fiado = {
  id: string;
  ref: string;
  nombre: string;
  monto: number;
  fecha: number;
};

export type Gasto = {
  id: string;
  monto: number;
  motivo: string;
  origen: "caja" | "bolsillo";
  fecha: number;
};

export type ConteoInsumo = { insumoId: string; habia: number; queda: number };

export type Conteo = {
  at: number;
  items: ConteoInsumo[];
};

export type Dia = {
  version: 1;
  abiertoEn: number;
  cambioInicial: number;
  cuentas: Cuenta[];
  platos: Plato[];
  insumos: Insumo[];
  secciones: Seccion[];
  unidades: Unidad[];
  pagos: Pago[];
  fiados: Fiado[];
  gastos: Gasto[];
  conteo: Conteo | null;
  cerrado: { at: number; contado: number; nota?: string } | null;
};

/** Las ocho mesas del salón, siempre presentes aunque estén libres. */
export const MESAS = [1, 2, 3, 4, 5, 6, 7, 8] as const;

export function quedan(plato: Plato): number {
  return plato.inicial - plato.vendidas - plato.merma;
}

export type EstadoPlato = "sinlimite" | "ok" | "bajo" | "agotado";

export function estadoPlato(plato: Plato): EstadoPlato {
  if (plato.inicial === 0) return "sinlimite";
  const q = quedan(plato);
  if (q <= 0) return "agotado";
  if (q <= plato.umbral) return "bajo";
  return "ok";
}

export type EstadoInsumo = "ok" | "bajo" | "reponer";

export function estadoInsumo(insumo: Insumo): EstadoInsumo {
  if (insumo.queda <= 0) return "reponer";
  if (insumo.queda <= insumo.umbral) return "bajo";
  return "ok";
}

/** Total de una cuenta, sin propina ni descuentos: la suma de sus líneas. */
export function totalCuenta(cuenta: Cuenta): number {
  return cuenta.lineas.reduce((s, l) => s + l.precio * l.cantidad, 0);
}

export function dinero(n: number): string {
  const v = Math.round(Math.abs(n));
  const miles = String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return (n < 0 ? "\u2212 " : "") + "Bs " + miles;
}

export function cantidad(n: number): string {
  return Number.isInteger(n) ? String(n) : String(n).replace(".", ",");
}

export function encuentraCuenta(dia: Dia, tipo: Cuenta["tipo"], ref: string | number): Cuenta | undefined {
  return dia.cuentas.find(
    (c) => c.tipo === tipo && (tipo === "mesa" ? c.numero === Number(ref) : c.ref === String(ref)),
  );
}
