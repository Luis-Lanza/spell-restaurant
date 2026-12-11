import { useEffect, useRef, useState } from "react";
import { animar, EASE, sinMovimiento } from "../components/animar";
import { useDia } from "../domain/store";
import {
  cantidad,
  dinero,
  estadoInsumo,
  estadoPlato,
  quedan,
  type Insumo,
  type Plato,
} from "../domain/types";
import "./preparacion.css";

type Tipo = "plato" | "insumo";
type Editando = { tipo: Tipo; idx: number | null; origen: HTMLElement | null };

const numero = (v: string) => {
  const n = Number(v.replace(/[^\d.,]/g, "").replace(",", "."));
  return Number.isFinite(n) ? n : 0;
};

export function Preparacion() {
  const { dia, despachar } = useDia();
  const [pane, setPane] = useState<"platos" | "insumos">("platos");
  const [tanda, setTanda] = useState<string | null>(null);
  const [compra, setCompra] = useState<string | null>(null);
  const [editando, setEditando] = useState<Editando | null>(null);
  const [aviso, setAviso] = useState("");
  const temporizador = useRef<number | undefined>(undefined);

  const decir = (m: string) => {
    setAviso(m);
    window.clearTimeout(temporizador.current);
    temporizador.current = window.setTimeout(() => setAviso(""), 2800);
  };

  const porRevisar = (p: Plato) => p.activo && (estadoPlato(p) === "bajo" || estadoPlato(p) === "agotado");
  const alertaPlatos = dia.platos.filter(porRevisar).length;
  const alertaInsumos = dia.insumos.filter((i) => estadoInsumo(i) !== "ok").length;

  return (
    <div className="prep">
      <div className="top">
        <span className="brand">
          Preparación del día
          <span>{new Date().toLocaleDateString("es-BO", { weekday: "long", day: "numeric", month: "long" })}</span>
        </span>
      </div>

      <div className="tabs" role="tablist">
        <button className="tab" role="tab" type="button" aria-selected={pane === "platos"} onClick={() => setPane("platos")}>
          Platos del día
          {alertaPlatos > 0 && <span className="alerta">{alertaPlatos} por revisar</span>}
        </button>
        <button className="tab" role="tab" type="button" aria-selected={pane === "insumos"} onClick={() => setPane("insumos")}>
          Insumos
          {alertaInsumos > 0 && <span className="alerta">{alertaInsumos} por revisar</span>}
        </button>
      </div>

      {pane === "platos" ? (
        <>
          <div className="cabecera">
            <p>
              Cargá lo que hay hoy. Cuando sale una tanda, agregala. Editar cambia el nombre, el precio o la
              sección del plato.
            </p>
            <div className="acciones">
              <button
                className="chico lleno"
                type="button"
                onClick={(ev) => setEditando({ tipo: "plato", idx: null, origen: ev.currentTarget })}
              >
                + Plato
              </button>
            </div>
          </div>

          <section className="panel">
            <div className="cab-tabla g-platos">
              <span>Plato</span>
              <span>Precio</span>
              <span>Inicial</span>
              <span>Vendidas</span>
              <span>Merma</span>
              <span>Quedan</span>
              <span>Estado</span>
              <span />
            </div>
            <div className="cuerpo">
              {dia.platos.length === 0 && (
                <div className="vacio">
                  <b>Todavía no cargaste la carta</b>
                  <span>Empezá con «+ Plato».</span>
                </div>
              )}
              {dia.platos.map((p, i) => {
                const e = estadoPlato(p);
                const q = Math.max(0, quedan(p));
                const pct = p.inicial > 0 ? Math.min(100, (q / p.inicial) * 100) : 0;
                const umbral = p.inicial > 0 ? Math.min(100, (p.umbral / p.inicial) * 100) : 0;
                return (
                  <div key={p.id}>
                    <div className="fila g-platos">
                      <span>
                        <button
                          className="nombre"
                          type="button"
                          onClick={(ev) => setEditando({ tipo: "plato", idx: i, origen: ev.currentTarget })}
                        >
                          <span className="n">{p.nombre}</span>
                          <span className="sec">{p.seccion}</span>
                        </button>
                      </span>
                      <span>{dinero(p.precio)}</span>
                      <span>{p.inicial === 0 ? "—" : p.inicial}</span>
                      <span>{p.vendidas}</span>
                      <span>{p.merma}</span>
                      <span>
                        {p.inicial === 0 ? (
                          <span className="sinlimite">sin límite</span>
                        ) : (
                          <span className={`nivel ${e === "ok" ? "" : e === "bajo" ? "bajo" : "cero"}`}>
                            <span className="barra">
                              <i style={{ width: `${pct}%` }} />
                              <u style={{ left: `${umbral}%` }} />
                            </span>
                            <span className="v">{q}</span>
                          </span>
                        )}
                      </span>
                      <span>
                        {p.activo === false ? (
                          <span className="stamp mute">sin hacer</span>
                        ) : e === "agotado" ? (
                          <span className="stamp danger">agotado</span>
                        ) : e === "bajo" ? (
                          <span className="stamp warn">bajo</span>
                        ) : null}
                      </span>
                      <span className="acc2">
                        <button
                          className="chico"
                          type="button"
                          onClick={(ev) => setEditando({ tipo: "plato", idx: i, origen: ev.currentTarget })}
                        >
                          Editar
                        </button>
                        {p.activo !== false && (
                          <button
                            className="chico"
                            type="button"
                            onClick={() => setTanda(tanda === p.id ? null : p.id)}
                          >
                            + Tanda
                          </button>
                        )}
                      </span>
                    </div>

                    {tanda === p.id && (
                      <div className="tanda">
                        <div className="fila-tanda">
                          <input
                            type="text"
                            inputMode="numeric"
                            defaultValue="10"
                            aria-label={`Porciones de ${p.nombre}`}
                            id="cantTanda"
                          />
                          <span className="ayuda">porciones que entran ahora de {p.nombre.toLowerCase()}</span>
                          <button
                            className="chico lleno"
                            type="button"
                            onClick={() => {
                              const valor = numero((document.getElementById("cantTanda") as HTMLInputElement).value);
                              if (valor <= 0) {
                                decir("La tanda tiene que ser mayor que cero.");
                                return;
                              }
                              despachar({ tipo: "tanda", platoId: p.id, cantidad: valor });
                              setTanda(null);
                              decir(`Entraron ${valor} de ${p.nombre.toLowerCase()}`);
                            }}
                          >
                            Agregar
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </>
      ) : (
        <>
          <div className="cabecera">
            <p>
              Lo que se compra seguido, con su precio por unidad. Marcá cuáles se cuentan al cierre del día.
            </p>
            <div className="acciones">
              <button
                className="chico lleno"
                type="button"
                onClick={(ev) => setEditando({ tipo: "insumo", idx: null, origen: ev.currentTarget })}
              >
                + Insumo
              </button>
            </div>
          </div>

          <section className="panel">
            <div className="cab-tabla g-insumos">
              <span>Insumo</span>
              <span>Queda</span>
              <span>Umbral</span>
              <span>Precio</span>
              <span>Estado</span>
              <span>Se cuenta al cierre</span>
              <span />
            </div>
            <div className="cuerpo">
              {dia.insumos.length === 0 && (
                <div className="vacio">
                  <b>Sin insumos cargados</b>
                  <span>Empezá con «+ Insumo».</span>
                </div>
              )}
              {dia.insumos.map((ins, i) => {
                const e = estadoInsumo(ins);
                return (
                  <div key={ins.id}>
                    <div className="fila g-insumos">
                      <span>
                        <span className={`riel ${e === "ok" ? "" : e}`} />
                        <button
                          className="nombre"
                          type="button"
                          style={{ display: "inline-block" }}
                          onClick={(ev) => setEditando({ tipo: "insumo", idx: i, origen: ev.currentTarget })}
                        >
                          <span className="n">{ins.nombre}</span>
                        </button>
                      </span>
                      <span>
                        {cantidad(ins.queda)} {ins.unidad}
                      </span>
                      <span>
                        {cantidad(ins.umbral)} {ins.unidad}
                      </span>
                      <span>
                        {dinero(ins.precio)} / {ins.unidad}
                      </span>
                      <span>
                        {e === "reponer" ? (
                          <span className="stamp danger rotado">reponer</span>
                        ) : e === "bajo" ? (
                          <span className="stamp warn">bajo</span>
                        ) : null}
                      </span>
                      <span>
                        <button
                          className="marca"
                          type="button"
                          aria-pressed={ins.cuentaAlCierre}
                          aria-label={`${ins.nombre} se cuenta al cierre`}
                          onClick={() => {
                            despachar({ tipo: "guardarInsumo", insumo: { ...ins, cuentaAlCierre: !ins.cuentaAlCierre } });
                            decir(
                              `${ins.nombre} ${ins.cuentaAlCierre ? "ya no se cuenta" : "se cuenta"} al cierre`,
                            );
                          }}
                        >
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M5 12.5l4.5 4.5L19 7" />
                          </svg>
                        </button>
                      </span>
                      <span className="acc2">
                        <button
                          className="chico"
                          type="button"
                          onClick={(ev) => setEditando({ tipo: "insumo", idx: i, origen: ev.currentTarget })}
                        >
                          Editar
                        </button>
                        <button className="chico" type="button" onClick={() => setCompra(compra === ins.id ? null : ins.id)}>
                          + Compra
                        </button>
                      </span>
                    </div>

                    {compra === ins.id && (
                      <div className="tanda">
                        <div className="fila-tanda">
                          <input
                            type="text"
                            inputMode="decimal"
                            defaultValue="1"
                            aria-label={`Cantidad de ${ins.nombre}`}
                            id="cantCompra"
                          />
                          <span className="ayuda">
                            {ins.unidad} que entran de {ins.nombre.toLowerCase()}
                          </span>
                          <button
                            className="chico lleno"
                            type="button"
                            onClick={() => {
                              const valor = numero((document.getElementById("cantCompra") as HTMLInputElement).value);
                              if (valor <= 0) {
                                decir("La compra tiene que ser mayor que cero.");
                                return;
                              }
                              despachar({ tipo: "compra", insumoId: ins.id, cantidad: valor });
                              setCompra(null);
                              decir(`Entraron ${cantidad(valor)} ${ins.unidad} de ${ins.nombre.toLowerCase()}`);
                            }}
                          >
                            Agregar
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </>
      )}

      {editando && (
        <ModalCarta
          editando={editando}
          onCerrar={() => setEditando(null)}
          onAviso={decir}
        />
      )}

      <div className={`toast ${aviso ? "on" : ""}`} role="status" aria-live="polite">
        {aviso}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- modal */

function ModalCarta({
  editando,
  onCerrar,
  onAviso,
}: {
  editando: Editando;
  onCerrar: () => void;
  onAviso: (m: string) => void;
}) {
  const { dia, despachar } = useDia();
  const esPlato = editando.tipo === "plato";
  const original = editando.idx === null ? null : esPlato ? dia.platos[editando.idx] : dia.insumos[editando.idx];

  const [nombre, setNombre] = useState(original?.nombre ?? "");
  const [precio, setPrecio] = useState(original ? String(original.precio) : "");
  const [seccion, setSeccion] = useState(esPlato ? ((original as Plato | null)?.seccion ?? dia.secciones[0] ?? "") : "");
  const [unidad, setUnidad] = useState(esPlato ? "" : ((original as Insumo | null)?.unidad ?? dia.unidades[0] ?? ""));
  const [umbral, setUmbral] = useState(original && !esPlato ? String((original as Insumo).umbral) : "");
  const [error, setError] = useState("");
  const [confirmar, setConfirmar] = useState(false);

  const caja = useRef<HTMLDivElement>(null);

  // El modal sale del botón que lo abrió y vuelve a él.
  useEffect(() => {
    const el = caja.current;
    const origen = editando.origen;
    if (!el || !origen || sinMovimiento()) return;
    const r = origen.getBoundingClientRect();
    const m = el.getBoundingClientRect();
    const sx = r.width / m.width;
    const sy = r.height / m.height;
    const dx = r.left + r.width / 2 - (m.left + m.width / 2);
    const dy = r.top + r.height / 2 - (m.top + m.height / 2);
    animar(el, [
      { transform: `translate(${dx}px,${dy}px) scale(${sx},${sy})`, borderRadius: "999px" },
      { transform: "none", borderRadius: "24px" },
    ], { duration: 300, easing: EASE });
  }, [editando]);

  const cerrar = () => {
    const el = caja.current;
    const origen = editando.origen;
    if (!el || !origen || sinMovimiento()) {
      onCerrar();
      return;
    }
    const r = origen.getBoundingClientRect();
    const m = el.getBoundingClientRect();
    const sx = r.width / m.width;
    const sy = r.height / m.height;
    const dx = r.left + r.width / 2 - (m.left + m.width / 2);
    const dy = r.top + r.height / 2 - (m.top + m.height / 2);
    const a = el.animate(
      [
        { transform: "none", borderRadius: "24px" },
        { transform: `translate(${dx}px,${dy}px) scale(${sx},${sy})`, borderRadius: "999px" },
      ],
      { duration: 280, easing: EASE, fill: "forwards" },
    );
    a.onfinish = () => onCerrar();
  };

  const guardar = () => {
    if (!nombre.trim()) {
      setError("Ponele un nombre.");
      return;
    }
    const p = numero(precio);
    if (p <= 0) {
      setError("El precio tiene que ser mayor que cero.");
      return;
    }
    if (esPlato) {
      if (!seccion) {
        setError("Elegí una sección.");
        return;
      }
      const base = (original as Plato | null) ?? {
        id: `plato-${Date.now().toString(36)}`,
        inicial: 0,
        vendidas: 0,
        merma: 0,
        umbral: 0,
        activo: true,
      };
      despachar({
        tipo: "guardarPlato",
        plato: { ...base, nombre: nombre.trim(), precio: p, seccion },
      });
      onAviso(editando.idx === null ? `${nombre.trim()} entró a la carta` : `${nombre.trim()} actualizado`);
    } else {
      if (!unidad) {
        setError("Elegí una unidad.");
        return;
      }
      const base = (original as Insumo | null) ?? {
        id: `insumo-${Date.now().toString(36)}`,
        queda: 0,
        cuentaAlCierre: true,
      };
      despachar({
        tipo: "guardarInsumo",
        insumo: { ...base, nombre: nombre.trim(), precio: p, unidad, umbral: numero(umbral) },
      });
      onAviso(editando.idx === null ? `${nombre.trim()} entró a los insumos` : `${nombre.trim()} actualizado`);
    }
    onCerrar();
  };

  const borrar = () => {
    if (!original) return;
    if (esPlato) despachar({ tipo: "borrarPlato", platoId: original.id });
    else despachar({ tipo: "borrarInsumo", insumoId: (original as Insumo).id });
    onAviso(`${original.nombre} borrado`);
    onCerrar();
  };

  const archivar = (activo: boolean) => {
    if (!original) return;
    despachar({ tipo: "archivarPlato", platoId: original.id, activo });
    onAviso(`${original.nombre} ${activo ? "vuelve a la carta" : "ya no se hace"}`);
    onCerrar();
  };

  const platoOriginal = esPlato ? (original as Plato | null) : null;
  const sePuedeBorrar = original !== null && (!esPlato || (original as Plato).vendidas === 0);

  return (
    <div
      className="velo"
      onMouseDown={(ev) => {
        if (ev.target === ev.currentTarget) cerrar();
      }}
    >
      <div
        className={`modal ${esPlato ? "" : "angosto"}`}
        ref={caja}
        role="dialog"
        aria-modal="true"
        aria-label={editando.idx === null ? `Nuevo ${editando.tipo}` : `Editar ${original?.nombre}`}
        onKeyDown={(ev) => {
          if (ev.key === "Escape") cerrar();
        }}
      >
        <p className="tit">
          {editando.idx === null ? (esPlato ? "Nuevo plato" : "Nuevo insumo") : `Editar ${original?.nombre}`}
        </p>

        <div className="campos">
          <div className="campo ancho">
            <label htmlFor="fNom">Nombre</label>
            <input id="fNom" value={nombre} onChange={(ev) => setNombre(ev.target.value)} autoFocus />
          </div>

          <div className="campo num">
            <label htmlFor="fPre">Precio</label>
            <input id="fPre" inputMode="decimal" value={precio} onChange={(ev) => setPrecio(ev.target.value)} placeholder="Bs" />
          </div>

          {esPlato ? (
            <Combo
              etiqueta="Sección"
              valor={seccion}
              opciones={dia.secciones}
              onElegir={setSeccion}
              onAgregar={(n) => despachar({ tipo: "agregarSeccion", nombre: n })}
              onQuitar={(n) => despachar({ tipo: "quitarSeccion", nombre: n })}
            />
          ) : (
            <>
              <Combo
                etiqueta="Unidad"
                valor={unidad}
                opciones={dia.unidades}
                onElegir={setUnidad}
                onAgregar={(n) => despachar({ tipo: "agregarUnidad", nombre: n })}
                onQuitar={(n) => despachar({ tipo: "quitarUnidad", nombre: n })}
              />
              <div className="campo num">
                <label htmlFor="fUmb">Umbral</label>
                <input id="fUmb" inputMode="decimal" value={umbral} onChange={(ev) => setUmbral(ev.target.value)} placeholder="0" />
              </div>
            </>
          )}
        </div>

        <div className="pie">
          <span className="fate">
            {original && !confirmar && sePuedeBorrar && (
              <button className="chico peligro" type="button" onClick={() => setConfirmar(true)}>
                Borrar
              </button>
            )}
            {original && !confirmar && esPlato && (
              <button className="chico" type="button" onClick={() => archivar(platoOriginal?.activo === false)}>
                {platoOriginal?.activo === false ? "Volver a la carta" : "Ya no se hace"}
              </button>
            )}
            {confirmar && (
              <>
                <span className="conf-txt">¿Borrar «{original?.nombre}»?</span>
                <button className="chico" type="button" onClick={() => setConfirmar(false)}>
                  No
                </button>
                <button className="chico peligro" type="button" onClick={borrar}>
                  Sí, borrar
                </button>
              </>
            )}
          </span>
          <span className="err">{error}</span>
          <button className="chico" type="button" onClick={cerrar}>
            Cancelar
          </button>
          <button className="chico lleno" type="button" onClick={guardar}>
            Guardar
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- combo */

function Combo({
  etiqueta,
  valor,
  opciones,
  onElegir,
  onAgregar,
  onQuitar,
}: {
  etiqueta: string;
  valor: string;
  opciones: string[];
  onElegir: (v: string) => void;
  onAgregar: (v: string) => void;
  onQuitar: (v: string) => void;
}) {
  const [abierto, setAbierto] = useState(false);
  const [creando, setCreando] = useState(false);
  const [nuevo, setNuevo] = useState("");
  const [error, setError] = useState("");
  const lista = useRef<HTMLSpanElement>(null);

  const agregar = () => {
    const n = nuevo.trim();
    if (!n) {
      setError("Ponele un nombre.");
      return;
    }
    if (opciones.some((o) => o.toLowerCase() === n.toLowerCase())) {
      setError("Ya hay una con ese nombre.");
      return;
    }
    onAgregar(n);
    onElegir(n);
    setCreando(false);
    setNuevo("");
    setError("");
    setAbierto(false);
  };

  return (
    <div className="campo">
      <label>{etiqueta}</label>
      <div className="combo" data-open={abierto ? "1" : "0"}>
        <button
          className="combo-btn"
          type="button"
          aria-haspopup="listbox"
          aria-expanded={abierto}
          onClick={() => {
            setAbierto((a) => !a);
            setCreando(false);
            setError("");
          }}
        >
          <span>{valor}</span>
          <svg className="chev" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M4 6.5 8 10.5 12 6.5" />
          </svg>
        </button>

        {abierto && (
          <span className="combo-lista" ref={lista} role="listbox">
            {!creando &&
              opciones.map((o) => (
                <button
                  key={o}
                  className="opt"
                  role="option"
                  type="button"
                  aria-selected={o === valor}
                  onClick={() => {
                    onElegir(o);
                    setAbierto(false);
                  }}
                >
                  {o}
                  {o !== valor && (
                    <span
                      className="borrar"
                      role="button"
                      aria-label={`Borrar ${o}`}
                      onClick={(ev) => {
                        ev.stopPropagation();
                        onQuitar(o);
                      }}
                    >
                      ×
                    </span>
                  )}
                </button>
              ))}

            {creando ? (
              <div className="op-form">
                <input
                  autoFocus
                  value={nuevo}
                  placeholder={`Nombre de la ${etiqueta.toLowerCase()}`}
                  onChange={(ev) => setNuevo(ev.target.value)}
                  onKeyDown={(ev) => {
                    if (ev.key === "Enter") agregar();
                  }}
                />
                <div className="op-acc">
                  <button className="chico" type="button" onClick={() => setCreando(false)}>
                    Cancelar
                  </button>
                  <button className="chico lleno" type="button" onClick={agregar}>
                    Agregar
                  </button>
                </div>
                <span className="err">{error}</span>
              </div>
            ) : (
              <button className="opt nuevo" type="button" onClick={() => setCreando(true)}>
                + {etiqueta}
              </button>
            )}
          </span>
        )}
      </div>
    </div>
  );
}
