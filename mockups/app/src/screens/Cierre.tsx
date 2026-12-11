import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDia } from "../domain/store";
import {
  cantidad,
  dinero,
  estadoInsumo,
  estadoPlato,
  quedan,
  totalCuenta,
  type Insumo,
} from "../domain/types";
import "./cierre.css";

const TOLERANCIA = 5;
const numero = (v: string) => {
  const n = Number(v.replace(/[^\d.,]/g, "").replace(",", "."));
  return Number.isFinite(n) ? n : 0;
};

export function Cierre() {
  const { dia, despachar } = useDia();
  const navegar = useNavigate();

  const [contado, setContado] = useState("");
  const [nota, setNota] = useState("");
  const [enConteo, setEnConteo] = useState(false);
  // El borrador guarda lo tipeado tal cual: si se reformatea en cada tecla,
  // la coma decimal desaparece antes de poder escribir el decimal.
  const [borrador, setBorrador] = useState<{ insumoId: string; habia: number; texto: string }[]>([]);
  const [aviso, setAviso] = useState("");

  /* ---------- la resta, calculada del día ---------- */
  const resumen = useMemo(() => {
    const efectivo = dia.pagos.reduce((s, p) => s + p.efectivo - p.vuelto, 0);
    const qr = dia.pagos.reduce((s, p) => s + p.qr, 0);
    const gastosCaja = dia.gastos.filter((g) => g.origen === "caja").reduce((s, g) => s + g.monto, 0);
    const gastosBolsillo = dia.gastos.filter((g) => g.origen === "bolsillo").reduce((s, g) => s + g.monto, 0);
    return {
      efectivo,
      qr,
      venta: efectivo + qr,
      gastosCaja,
      gastosBolsillo,
      esperado: efectivo + dia.cambioInicial - gastosCaja,
    };
  }, [dia]);

  const abiertas = dia.cuentas.length;
  const insumosConteo = dia.insumos.filter((i) => i.cuentaAlCierre);
  const porciones = dia.platos.filter((p) => p.inicial > 0);
  const fiadosHoy = dia.fiados;

  const contadoNum = contado.trim() === "" ? null : numero(contado);
  const diferencia = contadoNum === null ? null : contadoNum - resumen.esperado;
  const abd = diferencia === null ? 0 : Math.abs(diferencia);
  const pideNota = diferencia !== null && abd > TOLERANCIA;
  const puedeCerrar = diferencia !== null && (!pideNota || nota.trim() !== "");

  const veredicto = () => {
    if (diferencia === null) {
      return (
        <>
          <span className="dicho">Contá el efectivo para ver la diferencia.</span>
        </>
      );
    }
    if (abd === 0) {
      return (
        <>
          <span className="stamp ok">cuadra</span>
          <span className="dicho">La caja cierra justa.</span>
        </>
      );
    }
    if (abd <= TOLERANCIA) {
      return (
        <>
          <span className="stamp warn">revisá</span>
          <span className="dicho">
            {diferencia > 0 ? "Sobran " : "Faltan "}
            {dinero(abd)} — dentro del margen, pero confirmá que está bien.
          </span>
        </>
      );
    }
    return (
      <>
        <span className="stamp danger rotado">descuadre</span>
        <span className="dicho">
          {diferencia > 0 ? "Sobran " : "Faltan "}
          {dinero(abd)} — hace falta una nota.
        </span>
      </>
    );
  };

  /* ---------- el paso del conteo ---------- */
  const abrirConteo = () => {
    setBorrador(
      insumosConteo.map((i) => {
        const previo = dia.conteo?.items.find((x) => x.insumoId === i.id);
        const desde = previo?.habia ?? i.queda;
        return { insumoId: i.id, habia: desde, texto: String(i.queda).replace(".", ",") };
      }),
    );
    setEnConteo(true);
  };

  const cambiarQueda = (id: string, valor: string) => {
    setBorrador((b) => b.map((x) => (x.insumoId === id ? { ...x, texto: valor } : x)));
  };

  const estadoDe = (i: Insumo, queda: number) => estadoInsumo({ ...i, queda });

  const selloDe = (i: Insumo, queda: number) => {
    const e = estadoDe(i, queda);
    if (e === "reponer") return <span className="stamp danger rotado">reponer</span>;
    if (e === "bajo") return <span className="stamp warn">bajo</span>;
    return null;
  };

  const resumenConteo = () => {
    let rep = 0;
    let bajos = 0;
    for (const b of borrador) {
      const insumo = dia.insumos.find((i) => i.id === b.insumoId);
      if (!insumo) continue;
      const e = estadoDe(insumo, numero(b.texto));
      if (e === "reponer") rep += 1;
      else if (e === "bajo") bajos += 1;
    }
    const partes: string[] = [];
    if (rep) partes.push(`${rep} por reponer`);
    if (bajos) partes.push(`${bajos} ${bajos === 1 ? "bajo" : "bajos"}`);
    return partes.length ? partes.join(" · ") : "Todo alcanza";
  };

  const guardarConteo = () => {
    despachar({
      tipo: "guardarConteo",
      items: borrador.map((b) => ({ insumoId: b.insumoId, habia: b.habia, queda: numero(b.texto) })),
    });
    setEnConteo(false);
    setAviso("Conteo guardado · el stock de hoy es el que abre mañana");
    window.setTimeout(() => setAviso(""), 3200);
  };

  const cerrarDia = () => {
    if (!puedeCerrar || contadoNum === null) return;
    despachar({ tipo: "cerrarDia", contado: contadoNum, nota: pideNota ? nota.trim() : undefined });
  };

  /* ---------- día ya cerrado ---------- */
  if (dia.cerrado) {
    return (
      <div className="cierre">
        <div className="top">
          <span className="brand">
            Cierre de caja
            <span>el día está cerrado</span>
          </span>
        </div>
        <div className="cerrado">
          <span className="stamp ok">cerrado</span>
          <h2>
            {dinero(resumen.venta)} vendidos · {dinero(dia.cerrado.contado)} contados
          </h2>
          <p>
            {dia.cerrado.nota
              ? `Quedó anotado: ${dia.cerrado.nota}`
              : "La caja cerró sin diferencia que explicar."}
          </p>
          <div className="acciones">
            <button className="chico" type="button" onClick={() => navegar("/caja")}>
              Volver a la caja
            </button>
            <button
              className="btn"
              type="button"
              onClick={() => {
                despachar({ tipo: "reiniciar" });
                navegar("/");
              }}
            >
              Empezar un día nuevo
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="cierre">
      <div className="top">
        <span className="brand">
          Cierre de caja
          <span>la plata y los insumos del día</span>
        </span>
        <button className="volver" type="button" onClick={() => navegar("/caja")}>
          ← Volver a la caja
        </button>
      </div>

      {enConteo ? (
        <section className="paso">
          <div className="paso-cab">
            <h2>Contar insumos</h2>
            <p>
              Los {insumosConteo.length} insumos que se cuentan al cierre. Lo que queda hoy es lo que abre
              mañana: de acá sale qué comprar.
            </p>
          </div>

          <div className="paso-lista">
            {borrador.map((b) => {
              const insumo = dia.insumos.find((i) => i.id === b.insumoId);
              if (!insumo) return null;
              const queda = numero(b.texto);
              const usado = Math.round((b.habia - queda) * 100) / 100;
              return (
                <div className="fila-ins" key={b.insumoId}>
                  <span className="nom">{insumo.nombre}</span>
                  <span className="habia">
                    había {cantidad(b.habia)} {insumo.unidad}
                  </span>
                  <span className="cid">
                    <input
                      type="text"
                      inputMode="decimal"
                      aria-label={`Lo que queda de ${insumo.nombre}`}
                      value={b.texto}
                      onChange={(ev) => cambiarQueda(b.insumoId, ev.target.value)}
                    />
                    <span className="u">{insumo.unidad}</span>
                  </span>
                  <span className="uso">
                    {usado <= 0 ? "no se usó" : `se ${usado <= 1 ? "usó" : "usaron"} ${cantidad(usado)} ${insumo.unidad}`}
                  </span>
                  <span className="sello">{selloDe(insumo, queda)}</span>
                </div>
              );
            })}
          </div>

          <div className="paso-pie">
            <span className="resumen">{resumenConteo()}</span>
            <button className="link" type="button" onClick={() => setEnConteo(false)}>
              Volver sin guardar
            </button>
            <button className="btn" type="button" onClick={guardarConteo}>
              Guardar conteo
            </button>
          </div>
        </section>
      ) : (
        <div className="caja-grid">
          <section className="resta">
            <div className="scroll">
              <div className="fila vendido">
                <span className="op" />
                <span className="lb">Total vendido hoy</span>
                <span className="v">{dinero(resumen.venta)}</span>
              </div>
              <div className="desglose">
                Efectivo {dinero(resumen.efectivo)} · QR {dinero(resumen.qr)} — {dia.pagos.length} cuentas
                cobradas
              </div>

              <div className="fila">
                <span className="op">+</span>
                <span className="lb">
                  Cambio inicial
                  <small>con el que se abrió el día</small>
                </span>
                <span className="v">{dinero(dia.cambioInicial)}</span>
              </div>

              <div className="fila">
                <span className="op">−</span>
                <span className="lb">
                  Gastos desde la caja
                  <small>
                    {dia.gastos.length} gastos
                    {resumen.gastosBolsillo > 0
                      ? ` · ${dinero(resumen.gastosBolsillo)} de bolsillo, aparte`
                      : ""}
                  </small>
                </span>
                <span className="v">{dinero(resumen.gastosCaja)}</span>
              </div>

              <div className="regla" />

              <div className="fila esperado">
                <span className="op">=</span>
                <span className="lb">Efectivo esperado</span>
                <span className="v">{dinero(resumen.esperado)}</span>
              </div>

              <div className="fila contado">
                <span className="op" />
                <span className="lb">
                  Efectivo contado
                  <small>lo que hay en la caja, con la plata en la mano</small>
                </span>
                <span className="v">
                  <input
                    type="text"
                    inputMode="decimal"
                    aria-label="Efectivo contado"
                    placeholder="—"
                    value={contado}
                    onChange={(ev) => setContado(ev.target.value)}
                  />
                </span>
              </div>

              <div className="fila diferencia">
                <span className="op">=</span>
                <span className="lb">Diferencia</span>
                <span
                  className={`v ${diferencia === null ? "vacio" : abd === 0 ? "bien" : abd <= TOLERANCIA ? "aviso" : "mal"}`}
                >
                  {diferencia === null ? "—" : dinero(diferencia)}
                </span>
              </div>

              <div className="veredicto">{veredicto()}</div>

              <div className={`nota ${pideNota ? "on" : ""}`}>
                <label htmlFor="nota">Nota obligatoria</label>
                <textarea
                  id="nota"
                  placeholder="Explicá la diferencia: qué pasó con esa plata"
                  value={nota}
                  onChange={(ev) => setNota(ev.target.value)}
                />
              </div>
            </div>

            <div className="pie-caja">
              <span className="abiertas">
                {abiertas === 0 ? (
                  <>
                    Mesas abiertas: <b>ninguna</b> · se puede cerrar
                  </>
                ) : (
                  <>
                    Quedan <b>{abiertas} cuentas sin cobrar</b> · se puede cerrar igual
                  </>
                )}
                {dia.conteo ? ` · insumos contados (${dia.conteo.items.length})` : ""}
              </span>
              <div className="fila-botones">
                <button className="chico" type="button" onClick={abrirConteo}>
                  {dia.conteo ? "Revisar conteo" : `Contar insumos (${insumosConteo.length})`}
                </button>
                <button className="btn" type="button" disabled={!puedeCerrar} onClick={cerrarDia}>
                  Cerrar el día
                </button>
              </div>
            </div>
          </section>

          <aside className="resto">
            <div className="bloque">
              <h2>
                Fiados del día{" "}
                <b>{dinero(fiadosHoy.reduce((s, f) => s + f.monto, 0))}</b>
              </h2>
              {fiadosHoy.length === 0 && <div className="fila2">Nadie quedó debiendo</div>}
              {fiadosHoy.map((f) => (
                <div className="fila2" key={f.id}>
                  <span>{f.nombre}</span>
                  <span className="m">{dinero(f.monto)}</span>
                </div>
              ))}
            </div>

            <div className="bloque">
              <h2>Porciones del día</h2>
              <table className="tabla">
                <thead>
                  <tr>
                    <th>Plato</th>
                    <th>Inicial</th>
                    <th>Vendidas</th>
                    <th>Merma</th>
                    <th>Quedan</th>
                  </tr>
                </thead>
                <tbody>
                  {porciones.map((p) => (
                    <tr key={p.id}>
                      <td>{p.nombre}</td>
                      <td>{p.inicial}</td>
                      <td>{p.vendidas}</td>
                      <td>{p.merma}</td>
                      <td>{Math.max(0, quedan(p))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="bloque">
              <h2>Insumos</h2>
              {dia.insumos.length === 0 && <div className="fila2">Sin insumos cargados</div>}
              {dia.insumos.map((i) => (
                <div className="ins" key={i.id}>
                  <span className="n">{i.nombre}</span>
                  <span className="q">
                    {i.queda === 1 ? "queda" : "quedan"} {cantidad(i.queda)} {i.unidad}
                  </span>
                  {i.cuentaAlCierre && estadoInsumo(i) !== "ok" && (
                    <span className={`stamp ${estadoInsumo(i) === "reponer" ? "danger rotado" : "warn"}`}>
                      {estadoInsumo(i) === "reponer" ? "reponer" : "bajo"}
                    </span>
                  )}
                </div>
              ))}
            </div>

            <div className="bloque">
              <h2>Cuentas abiertas</h2>
              {dia.cuentas.length === 0 && <div className="fila2">Ninguna: todo cobrado</div>}
              {dia.cuentas.map((c) => (
                <div className="fila2" key={c.id}>
                  <span>{c.ref}</span>
                  <span className="m">{dinero(totalCuenta(c))}</span>
                </div>
              ))}
            </div>
          </aside>
        </div>
      )}

      {aviso && (
        <div className="toast on" role="status" aria-live="polite">
          {aviso}
        </div>
      )}

      {/* se usa para que el cierre sepa si quedó algo por preparar */}
      <span hidden>{porciones.filter((p) => estadoPlato(p) === "bajo").length}</span>
    </div>
  );
}
