import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { animar, EASE } from "../components/animar";
import { alternarNota, notasDe, NOTAS } from "../domain/notas";
import { useDia } from "../domain/store";
import { dinero, estadoPlato, quedan, type Linea, type Plato } from "../domain/types";
import "./comanda.css";

/**
 * La toma de comanda del mockup 01: tres pasos dentro del mismo teléfono.
 *
 * elegir → notas → enviado. El envío sale de la pantalla de notas, no de la
 * de elegir: lo que se manda es lo que el mesero acaba de leer.
 */
type Paso = "elegir" | "notas" | "enviado";

/** Lo que la cocina va a leer: la foto del pedido en el momento de enviarlo. */
type Ticket = {
  ref: string;
  hora: string;
  lineas: { id: string; cantidad: number; nombre: string; nota?: string }[];
};

const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

const hora = () =>
  new Date().toLocaleTimeString("es-BO", { hour: "2-digit", minute: "2-digit", hour12: false });

export function Comanda() {
  const { dia, despachar } = useDia();
  const { id } = useParams();
  const navegar = useNavigate();

  const cuenta = dia.cuentas.find((c) => c.id === id);
  const secciones = useMemo(() => {
    const conPlatos = new Set(dia.platos.filter((p) => p.activo).map((p) => p.seccion));
    return dia.secciones.filter((s) => conPlatos.has(s));
  }, [dia.platos, dia.secciones]);

  const [paso, setPaso] = useState<Paso>("elegir");
  const [seccion, setSeccion] = useState(secciones[0] ?? "");
  const [abierta, setAbierta] = useState<string | null>(null);
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const bloque = useRef<HTMLDivElement>(null);

  // El bloque de notas se despliega animando su altura: el contenido de abajo
  // sube acompañando en vez de saltar.
  useEffect(() => {
    if (!abierta || !bloque.current) return;
    const el = bloque.current;
    animar(
      el,
      [
        { height: "0px", opacity: 0 },
        { height: `${el.scrollHeight}px`, opacity: 1 },
      ],
      { duration: 200, easing: EASE },
    );
  }, [abierta]);

  if (!cuenta) {
    return (
      <div className="comanda">
        <div className="vacio">
          <b>Esa cuenta no existe</b>
          <span>Puede que ya se haya cobrado.</span>
        </div>
        <div className="cartbar">
          <button className="btn" type="button" onClick={() => navegar("/mesas")}>
            Volver al mapa
          </button>
        </div>
      </div>
    );
  }

  // El pedido es lo que todavía no salió a cocina: lo enviado no se toca.
  const pendientes = cuenta.lineas.filter((l) => !l.enviada);
  const unidades = pendientes.reduce((s, l) => s + l.cantidad, 0);
  const totalPedido = pendientes.reduce((s, l) => s + l.precio * l.cantidad, 0);

  const pendienteDe = (platoId: string) =>
    cuenta.lineas.find((l) => l.platoId === platoId && !l.enviada);

  /** Lo que ya salió a cocina de ese plato: no se edita, se suma aparte. */
  const enCocina = (platoId: string) =>
    cuenta.lineas
      .filter((l) => l.platoId === platoId && l.enviada)
      .reduce((s, l) => s + l.cantidad, 0);

  /** Porciones que le quedan al plato. `false` = sin límite. */
  const tope = (p: Plato): number | false => (p.inicial > 0 ? quedan(p) : false);

  // El tope es el que muestra el sello: se cuenta lo que va en el pedido, no lo
  // que ya salió. Contar lo enviado contra el mismo stock dejaba el `+` mudo
  // justo en las mesas que ya pidieron ese plato.
  const alTope = (p: Plato, cantidad: number) => {
    const limite = tope(p);
    return limite !== false && cantidad >= limite;
  };

  const cambiar = (platoId: string, cantidad: number) =>
    despachar({ tipo: "ponerCantidad", cuentaId: cuenta.id, platoId, cantidad });

  const sumar = (p: Plato) => {
    const actual = pendienteDe(p.id)?.cantidad ?? 0;
    if (alTope(p, actual)) return;
    cambiar(p.id, actual + 1);
  };

  const restar = (p: Plato) => {
    const actual = pendienteDe(p.id)?.cantidad ?? 0;
    cambiar(p.id, Math.max(0, actual - 1));
  };

  const cerrar = () => {
    // Una cuenta que se abrió por error no debe quedar vacía en el mapa.
    if (cuenta.lineas.length === 0) despachar({ tipo: "descartarCuenta", cuentaId: cuenta.id });
    navegar("/mesas");
  };

  const enviar = () => {
    setTicket({
      ref: cuenta.ref,
      hora: hora(),
      lineas: pendientes.map((l) => ({
        id: l.id,
        cantidad: l.cantidad,
        nombre: l.nombre,
        nota: l.nota,
      })),
    });
    despachar({ tipo: "enviar", cuentaId: cuenta.id });
    setAbierta(null);
    setPaso("enviado");
  };

  // ---------- pantalla 1 · elegir ----------
  const platos = dia.platos.filter((p) => p.activo && p.seccion === seccion);

  const fila = (p: Plato) => {
    const estado = estadoPlato(p);
    const limite = tope(p);
    const qty = pendienteDe(p.id)?.cantidad ?? 0;
    const yaSalio = enCocina(p.id);

    const info = (
      <span className="info">
        <b className="nm">{p.nombre}</b>
        <span className="sub">
          <span className="pr">{dinero(p.precio)}</span>
          {limite !== false && (
            <span className="stamp warn">
              quedan <span className="n">{limite}</span>
            </span>
          )}
          {yaSalio > 0 && <span className="ya">{yaSalio} en cocina</span>}
        </span>
      </span>
    );

    if (estado === "agotado") {
      return (
        <div className="fila dis" key={p.id}>
          <span className="info">
            <b className="nm">{p.nombre}</b>
            <span className="sub">
              <span className="pr">{dinero(p.precio)}</span>
              <span className="stamp danger rotado">agotado</span>
            </span>
          </span>
        </div>
      );
    }

    if (qty === 0) {
      return (
        <button
          className="fila"
          key={p.id}
          type="button"
          aria-label={`Sumar ${p.nombre}`}
          onClick={() => sumar(p)}
        >
          {info}
          <span className="go" aria-hidden="true">
            +
          </span>
        </button>
      );
    }

    return (
      <div className="fila plain" key={p.id}>
        {info}
        <span className="stepper">
          <button className="k" type="button" aria-label={`Restar ${p.nombre}`} onClick={() => restar(p)}>
            −
          </button>
          <span className="q">{qty}</span>
          <button
            className="k"
            type="button"
            aria-label={`Sumar ${p.nombre}`}
            disabled={alTope(p, qty)}
            onClick={() => sumar(p)}
          >
            +
          </button>
        </span>
      </div>
    );
  };

  const subtitulo = `${cuenta.mesero ?? "Ana"}${cuenta.nombre ? ` · ${cuenta.nombre}` : ""} · ${plural(
    cuenta.lineas.length,
    "plato",
    "platos",
  )}`;

  const elegir = (
    <>
      <div className="shead">
        <button
          className="x toca"
          type="button"
          aria-label="Cerrar y volver al mapa"
          onClick={cerrar}
        >
          ✕
        </button>
        <span className="t">
          <b>{cuenta.ref}</b>
          <span>{subtitulo}</span>
        </span>
      </div>

      <div className="tabs" role="tablist">
        {secciones.map((s) => (
          <button
            key={s}
            className="tab"
            role="tab"
            type="button"
            aria-selected={seccion === s}
            onClick={() => setSeccion(s)}
          >
            {s}
          </button>
        ))}
      </div>

      <div className="list">
        {platos.length === 0 ? (
          <div className="vacio">
            <b>Esta sección está vacía</b>
            <span>Agregá platos desde Preparación del día.</span>
          </div>
        ) : (
          platos.map(fila)
        )}
      </div>

      <div className="cartbar">
        <div className="sum">
          <span>
            {unidades === 0 ? "Sin platos todavía" : `${plural(unidades, "unidad", "unidades")} en el pedido`}
          </span>
          <b>{dinero(totalPedido)}</b>
        </div>
        <button
          className="btn"
          type="button"
          disabled={unidades === 0}
          onClick={() => setPaso("notas")}
        >
          Revisar y enviar
        </button>
      </div>
    </>
  );

  // ---------- pantalla 2 · notas ----------
  const linea = (l: Linea) => {
    const abiertaAhora = abierta === l.id;
    const notas = notasDe(l.nota);
    const plato = dia.platos.find((p) => p.id === l.platoId);

    return (
      <div className={`cline ${abiertaAhora ? "open" : ""}`} key={l.id}>
        <div className="top">
          <span className="info">
            <b className="nm">{l.nombre}</b>
            <span className="pr">
              {dinero(l.precio)}
              {l.cantidad > 1 ? ` · total ${dinero(l.precio * l.cantidad)}` : ""}
            </span>
          </span>
          {plato && (
            <span className="stepper">
              <button
                className="k"
                type="button"
                aria-label={`Restar ${l.nombre}`}
                onClick={() => restar(plato)}
              >
                −
              </button>
              <span className="q">{l.cantidad}</span>
              <button
                className="k"
                type="button"
                aria-label={`Sumar ${l.nombre}`}
                disabled={alTope(plato, l.cantidad)}
                onClick={() => sumar(plato)}
              >
                +
              </button>
            </span>
          )}
        </div>

        <button
          className="noterow"
          type="button"
          aria-expanded={abiertaAhora}
          onClick={() => setAbierta(abiertaAhora ? null : l.id)}
        >
          <span aria-hidden="true">✎</span>
          <span>{notas.length > 0 ? "Notas" : "Agregar nota"}</span>
          {notas.length > 0 && <span className="cnt">· {notas.length}</span>}
          <span className="chev" aria-hidden="true">
            ⌄
          </span>
        </button>

        {abiertaAhora && (
          <div className="notes" ref={bloque}>
            <div className="lbl">Notas para la cocina</div>
            {NOTAS.map((nota) => {
              const encendida = notas.includes(nota);
              return (
                <button
                  key={nota}
                  className={`opt ${encendida ? "on" : ""}`}
                  type="button"
                  aria-pressed={encendida}
                  onClick={() =>
                    despachar({
                      tipo: "ponerNota",
                      cuentaId: cuenta.id,
                      lineaId: l.id,
                      nota: alternarNota(l.nota, nota) ?? "",
                    })
                  }
                >
                  <span className="box" aria-hidden="true">
                    {encendida ? "✓" : ""}
                  </span>
                  {nota}
                </button>
              );
            })}

            {notas.length > 0 && (
              <div className="preview">
                <em>Cocina va a leer</em>
                <span className="anot">
                  {l.cantidad} × {l.nombre} ↳ {notas.join(" · ")}
                </span>
              </div>
            )}

            <button className="btn-done" type="button" onClick={() => setAbierta(null)}>
              Listo
            </button>
          </div>
        )}
      </div>
    );
  };

  const notas = (
    <>
      <div className="shead">
        <button
          className="x toca"
          type="button"
          aria-label="Volver a elegir platos"
          onClick={() => {
            setAbierta(null);
            setPaso("elegir");
          }}
        >
          ←
        </button>
        <span className="t">
          <b>{cuenta.ref}</b>
          <span>
            {plural(unidades, "unidad", "unidades")} · {plural(pendientes.length, "plato", "platos")}
          </span>
        </span>
      </div>

      <div className="cart">
        {pendientes.length === 0 ? (
          <div className="vacio">
            <b>El pedido quedó vacío</b>
            <span>Volvé a elegir platos para mandarle algo a la cocina.</span>
          </div>
        ) : (
          pendientes.map(linea)
        )}
      </div>

      <div className="foot">
        <div className="sum">
          <span>Total del pedido</span>
          <b>{dinero(totalPedido)}</b>
        </div>
        <button className="btn" type="button" disabled={pendientes.length === 0} onClick={enviar}>
          Enviar a cocina
        </button>
      </div>
    </>
  );

  // ---------- pantalla 3 · enviado ----------
  const enviado = ticket && (
    <>
      <div className="shead">
        <span className="t">
          <b>{cuenta.ref}</b>
          <span>Comanda enviada</span>
        </span>
      </div>

      <div className="done">
        <div className="badge-ok" aria-hidden="true">
          ✓
        </div>
        <h2>Comanda enviada</h2>
        <p>La cocina la ve en su cola, ordenada por hora de llegada.</p>

        <div className="ticket">
          <div className="lbl">Lo que recibe la cocina</div>
          <div className="th">
            <b>{ticket.ref}</b>
            <span>{ticket.hora}</span>
          </div>
          <ul>
            {ticket.lineas.map((l) => {
              const suyas = notasDe(l.nota);
              return (
                <li key={l.id} className={suyas.length > 0 ? "noted" : ""}>
                  {l.cantidad} × {l.nombre}
                  {suyas.length > 0 && <span className="anot">{suyas.join(" · ")}</span>}
                </li>
              );
            })}
          </ul>
        </div>

        <div className="salidas">
          <button className="btn" type="button" onClick={() => navegar("/mesas")}>
            Volver al mapa de mesas
          </button>
          <button
            className="btn soft"
            type="button"
            onClick={() => {
              setTicket(null);
              setPaso("elegir");
            }}
          >
            Seguir sumando platos
          </button>
        </div>
      </div>
    </>
  );

  return (
    <div className="comanda">
      <div className="status">
        <span>{hora()}</span>
        <i aria-hidden="true">
          <b />
          <b />
          <b />
          <b />
        </i>
      </div>

      {paso === "elegir" && elegir}
      {paso === "notas" && notas}
      {paso === "enviado" && enviado}
    </div>
  );
}
