import { useEffect, useRef, useState, type PointerEvent as PMouseEvent } from "react";
import { useNavigate } from "react-router-dom";
import { animar, sinMovimiento } from "../components/animar";
import { proximaLlevar } from "../domain/reducer";
import { useDia } from "../domain/store";
import {
  dinero,
  estadoPlato,
  MESAS,
  totalCuenta,
  type Cuenta,
} from "../domain/types";
import "./mapa.css";

const UMBRAL = 56;
const RESISTENCIA = 0.32;

/** «32 min» hasta la hora; después, «1 h 12 min», como el mockup. */
const tiempo = (desde: number) => {
  const m = Math.max(0, Math.round((Date.now() - desde) / 60000));
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r === 0 ? `${h} h` : `${h} h ${r} min`;
};

const listos = (c: Cuenta) => c.lineas.filter((l) => l.estado === "listo");

/** El único sello que entra en la tarjeta: los platos que ya están en el pase. */
function SelloListos({ n }: { n: number }) {
  if (n === 0) return null;
  return <span className="stamp ok">{`✓ ${n} LISTO${n > 1 ? "S" : ""}`}</span>;
}

export function Mapa() {
  const { dia, despachar } = useDia();
  const navegar = useNavigate();

  const [idx, setIdx] = useState(0);
  const [dx, setDx] = useState(0);
  const [arrastrando, setArrastrando] = useState(false);
  const [offline, setOffline] = useState(false);
  const [pase, setPase] = useState<string | null>(null);
  const [aviso, setAviso] = useState("");

  const arrastre = useRef({ x0: 0, y0: 0, eje: null as "x" | "y" | null, movido: false });
  const sheet = useRef<HTMLDivElement>(null);

  const mesas = MESAS.map((n) => dia.cuentas.find((c) => c.tipo === "mesa" && c.numero === n));
  const llevar = dia.cuentas.filter((c) => c.tipo === "llevar");
  const abiertas = mesas.filter(Boolean) as Cuenta[];
  // Lo vendido hoy sale de los pagos, igual que la resta del cierre: es plata
  // cobrada, no plata sentada en una mesa.
  const ventaHoy = dia.pagos.reduce((s, p) => s + p.efectivo - p.vuelto + p.qr, 0);
  const agotados = dia.platos.filter((p) => estadoPlato(p) === "agotado").length;

  const temporizador = useRef<number | undefined>(undefined);
  const decir = (m: string) => {
    setAviso(m);
    window.clearTimeout(temporizador.current);
    temporizador.current = window.setTimeout(() => setAviso(""), 2600);
  };

  // Arrastre horizontal entre las dos pantallas.
  const alBajar = (ev: PMouseEvent) => {
    if ((ev.target as HTMLElement).closest(".sheet-wrap")) return;
    arrastre.current = { x0: ev.clientX, y0: ev.clientY, eje: null, movido: false };
    setArrastrando(true);
  };

  const alMover = (ev: PMouseEvent) => {
    const a = arrastre.current;
    if (!arrastrando) return;
    const ddx = ev.clientX - a.x0;
    const ddy = ev.clientY - a.y0;

    if (!a.eje) {
      if (Math.abs(ddx) < 6 && Math.abs(ddy) < 6) return;
      a.eje = Math.abs(ddx) > Math.abs(ddy) ? "x" : "y";
      if (a.eje === "x") (ev.currentTarget as HTMLElement).setPointerCapture(ev.pointerId);
    }
    if (a.eje !== "x") return;

    a.movido = true;
    const enBorde = (idx === 0 && ddx > 0) || (idx === 1 && ddx < 0);
    setDx(enBorde ? ddx * RESISTENCIA : ddx);
  };

  const alSoltar = () => {
    setArrastrando(false);
    if (arrastre.current.eje === "x") {
      if (dx < -UMBRAL && idx === 0) setIdx(1);
      else if (dx > UMBRAL && idx === 1) setIdx(0);
    }
    setDx(0);
  };

  const abrirMesa = (n: number) => {
    if (arrastre.current.movido) return;
    const cuenta = dia.cuentas.find((c) => c.tipo === "mesa" && c.numero === n);
    if (!cuenta) {
      despachar({ tipo: "abrirCuenta", mesa: n });
      navegar(`/mesas/m${n}`);
      return;
    }
    if (listos(cuenta).length > 0) {
      setPase(cuenta.id);
      return;
    }
    navegar(`/mesas/${cuenta.id}`);
  };

  const abrirLlevar = (c: Cuenta) => {
    if (arrastre.current.movido) return;
    if (listos(c).length > 0) {
      setPase(c.id);
      return;
    }
    navegar(`/mesas/${c.id}`);
  };

  const nuevaCuenta = () => {
    const numero = proximaLlevar(dia);
    despachar({ tipo: "abrirCuenta" });
    navegar(`/mesas/llevar-${numero}`);
  };

  const cuentaPase = dia.cuentas.find((c) => c.id === pase);

  useEffect(() => {
    if (!cuentaPase) return;
    animar(sheet.current, [{ transform: "translateY(102%)" }, { transform: "none" }], {
      duration: 200,
      easing: "cubic-bezier(.38,.49,0,1)",
    });
  }, [cuentaPase]);

  useEffect(() => {
    const alTeclear = (ev: KeyboardEvent) => {
      if (ev.key === "ArrowRight") setIdx(1);
      if (ev.key === "ArrowLeft") setIdx(0);
      if (ev.key !== "Escape") return;
      if (pase) cerrarPase();
      else navegar("/");
    };
    window.addEventListener("keydown", alTeclear);
    return () => window.removeEventListener("keydown", alTeclear);
  }, [pase, despachar]);

  const cerrarPase = () => {
    if (sinMovimiento()) {
      setPase(null);
      return;
    }
    const el = sheet.current;
    if (!el || typeof el.animate !== "function") {
      setPase(null);
      return;
    }
    const a = el.animate([{ transform: "none" }, { transform: "translateY(102%)" }], {
      duration: 160,
      easing: "cubic-bezier(.38,.49,0,1)",
    });
    a.onfinish = () => setPase(null);
  };

  const yaLosLleve = () => {
    if (!cuentaPase) return;
    despachar({ tipo: "entregarListos", cuentaId: cuentaPase.id });
    cerrarPase();
    decir(`${cuentaPase.ref}: los platos ya salieron`);
  };

  return (
    <div className="mapa">
      <div className="status">
        <span>
          {new Date().toLocaleTimeString("es-BO", { hour: "2-digit", minute: "2-digit", hour12: false })}
        </span>
        <button
          className="sig"
          type="button"
          aria-pressed={offline}
          title="Simular sin conexión"
          aria-label="Simular sin conexión"
          onClick={() => setOffline((o) => !o)}
        >
          <i />
          <i />
          <i />
          <i />
        </button>
      </div>

      <div className={`band ${offline ? "on" : ""}`}>
        <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
          <path d="M8 3v6M8 12.6v.1" />
          <circle cx="8" cy="8" r="6.6" />
        </svg>
        Sin conexión · se guarda igual
      </div>

      <div className="head">
        <div className="seg" role="tablist">
          <button
            className="opt"
            role="tab"
            aria-selected={idx === 0}
            onClick={() => setIdx(0)}
            type="button"
          >
            Mesas
          </button>
          <button
            className="opt"
            role="tab"
            aria-selected={idx === 1}
            onClick={() => setIdx(1)}
            type="button"
          >
            Para llevar
          </button>
        </div>

        <div className="sum">
          {idx === 0 ? (
            <b>{abiertas.length} abiertas</b>
          ) : (
            <b>
              {llevar.length} {llevar.length === 1 ? "cuenta" : "cuentas"}
            </b>
          )}
          <span className="dot" />
          <b>{dinero(ventaHoy)}</b>
          <span>hoy</span>
          {agotados > 0 && (
            <>
              <span className="dot" />
              <span className="stamp warn">{`${agotados} AGOTADO${agotados > 1 ? "S" : ""}`}</span>
            </>
          )}
        </div>
      </div>

      <div
        className="pager"
        onPointerDown={alBajar}
        onPointerMove={alMover}
        onPointerUp={alSoltar}
        onPointerCancel={alSoltar}
      >
        <div
          className={`track ${arrastrando ? "arrastrando" : ""}`}
          style={{ transform: `translateX(calc(${idx * -100}% + ${dx}px))` }}
        >
          <div className="pane">
            <div className="g">
              {mesas.map((cuenta, i) => {
                const n = MESAS[i];
                if (!cuenta) {
                  return (
                    <button key={n} className="mesa" type="button" onClick={() => abrirMesa(n)}>
                      <div className="top">
                        <span className="lb">Mesa</span>
                      </div>
                      <span className="big">{n}</span>
                      <div className="foot">
                        <span className="free-l">Libre</span>
                      </div>
                    </button>
                  );
                }
                return (
                  <button
                    key={n}
                    className={`mesa ${cuenta.pidioCuenta ? "due" : "busy"}`}
                    type="button"
                    onClick={() => abrirMesa(n)}
                  >
                    <div className="top">
                      <span className="lb">Mesa</span>
                      <SelloListos n={listos(cuenta).length} />
                    </div>
                    <span className="big">{n}</span>
                    <div className="foot">
                      <span className="amt">{dinero(totalCuenta(cuenta))}</span>
                      <span className="meta">
                        {cuenta.pidioCuenta
                          ? `Por cobrar · ${tiempo(cuenta.abiertaEn)}`
                          : `${tiempo(cuenta.abiertaEn)} · ${cuenta.mesero}`}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pane">
            {llevar.length === 0 && (
              <div className="empty">
                <b>Sin cuentas para llevar</b>
                <span>Cuando alguien pida para llevar, la cuenta aparece acá.</span>
              </div>
            )}
            {llevar.map((c) => (
              <button
                key={c.id}
                className={`llev ${c.pidioCuenta ? "due" : ""}`}
                type="button"
                onClick={() => abrirLlevar(c)}
              >
                <span className="n">{c.ref}</span>
                <span className="info">
                  <span className="meta">
                    {c.nombre ? `${c.nombre} · ` : ""}
                    {tiempo(c.abiertaEn)}
                  </span>
                  <SelloListos n={listos(c).length} />
                </span>
                <span className="amt">{dinero(totalCuenta(c))}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {idx === 1 && (
        <div className="bar">
          <button className="btn" type="button" onClick={nuevaCuenta}>
            + Nueva cuenta
          </button>
        </div>
      )}

      <div className={`sheet-wrap ${cuentaPase ? "on" : ""}`} hidden={!cuentaPase}>
        <button className="scrim" type="button" aria-label="Cerrar" onClick={cerrarPase} />
        <div className="sheet" ref={sheet} role="dialog" aria-modal="true" aria-label="Platos listos">
          <div className="grab" />
          {cuentaPase && (
            <>
              <div className="sh-hd">
                <span className="lb">En el pase</span>
                <b>{cuentaPase.ref}</b>
              </div>
              <div className="sh-list">
                {listos(cuentaPase).map((l) => (
                  <div className="sh-item" key={l.id}>
                    <div className="sh-ln">
                      <span className="q">{`${l.cantidad}×`}</span>
                      <span>{l.nombre}</span>
                    </div>
                    {l.nota && <span className="nota">↳ {l.nota}</span>}
                  </div>
                ))}
              </div>
              <div className="sh-ft">
                <button className="btn" type="button" onClick={yaLosLleve}>
                  Ya los llevé
                </button>
                <button
                  className="btn soft"
                  type="button"
                  onClick={() => {
                    cerrarPase();
                    navegar(`/mesas/${cuentaPase.id}`);
                  }}
                >
                  Agregar pedido
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      <div className={`toast ${aviso ? "on" : ""}`} role="status" aria-live="polite">
        {aviso}
      </div>
    </div>
  );
}
