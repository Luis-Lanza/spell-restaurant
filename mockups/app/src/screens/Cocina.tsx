import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDia } from "../domain/store";
import type { Cuenta, EstadoLinea, Linea } from "../domain/types";
import "./cocina.css";

type Columna = "pendiente" | "preparando" | "pase";

const minutos = (desde: number) => Math.max(0, Math.round((Date.now() - desde) / 60000));

/** Lo que la cocina ve de una cuenta: solo lo que ya salió a cocina y no se entregó. */
function activas(c: Cuenta): Linea[] {
  return c.lineas.filter((l) => l.enviada && l.estado !== "entregado");
}

function columnaDe(c: Cuenta): Columna | null {
  const ls = activas(c);
  if (ls.length === 0) return null;
  const listas = ls.filter((l) => l.estado === "listo").length;
  if (listas === 0) return "pendiente";
  if (listas < ls.length) return "preparando";
  return "pase";
}

const TITULOS: Record<Columna, string> = {
  pendiente: "Pendiente",
  preparando: "Preparando",
  pase: "Pase",
};

export function Cocina() {
  const { dia, despachar } = useDia();
  const navegar = useNavigate();
  const [offline, setOffline] = useState(false);
  const [sobre, setSobre] = useState<Columna | null>(null);
  const [arrastrando, setArrastrando] = useState<string | null>(null);
  const arrastrandoId = useRef<string | null>(null);

  const porColumna = useMemo(() => {
    const grupos: Record<Columna, Cuenta[]> = { pendiente: [], preparando: [], pase: [] };
    for (const c of dia.cuentas) {
      const col = columnaDe(c);
      if (col) grupos[col].push(c);
    }
    const orden = (a: Cuenta, b: Cuenta) =>
      Math.min(...a.lineas.filter((l) => l.enviada).map((l) => l.pedidaEn)) -
      Math.min(...b.lineas.filter((l) => l.enviada).map((l) => l.pedidaEn));
    grupos.pendiente.sort(orden);
    grupos.preparando.sort(orden);
    grupos.pase.sort(orden);
    return grupos;
  }, [dia.cuentas]);

  const todas = [...porColumna.pendiente, ...porColumna.preparando, ...porColumna.pase];
  const lineasActivas = todas.flatMap(activas);
  const listas = lineasActivas.filter((l) => l.estado === "listo").length;
  const falta = lineasActivas.length - listas;

  const tocarLinea = (l: Linea) => {
    if (l.estado === "entregado") return;
    const estado: EstadoLinea = l.estado === "listo" ? "pendiente" : "listo";
    despachar({ tipo: "marcarLinea", lineaId: l.id, estado });
  };

  /** La tecla 1 y la 2 toman la primera y la segunda comanda pendiente. */
  const empezar = (indice: number) => {
    const cuenta = porColumna.pendiente[indice];
    if (!cuenta) return;
    const primera = activas(cuenta).find((l) => l.estado === "pendiente");
    if (primera) despachar({ tipo: "marcarLinea", lineaId: primera.id, estado: "listo" });
  };

  /** Soltar una tarjeta en otra columna es el atajo masivo. */
  const soltarEn = (col: Columna) => {
    const id = arrastrandoId.current;
    if (!id) return;
    const cuenta = dia.cuentas.find((c) => c.id === id);
    setSobre(null);
    setArrastrando(null);
    arrastrandoId.current = null;
    if (!cuenta) return;

    const ls = activas(cuenta);
    if (col === "pase") {
      ls.filter((l) => l.estado !== "listo").forEach((l) => despachar({ tipo: "marcarLinea", lineaId: l.id, estado: "listo" }));
      return;
    }
    if (col === "pendiente") {
      // Un plato entregado no vuelve atrás: reabrirlo es resucitarlo.
      if (ls.some((l) => l.estado === "entregado")) return;
      ls.filter((l) => l.estado === "listo").forEach((l) => despachar({ tipo: "marcarLinea", lineaId: l.id, estado: "pendiente" }));
      return;
    }
    const primero = ls.find((l) => l.estado === "pendiente");
    if (primero) despachar({ tipo: "marcarLinea", lineaId: primero.id, estado: "listo" });
  };

  useEffect(() => {
    const alTeclear = (ev: KeyboardEvent) => {
      if (ev.key === "1") empezar(0);
      if (ev.key === "2") empezar(1);
      if (ev.key === "Escape") navegar("/");
    };
    window.addEventListener("keydown", alTeclear);
    return () => window.removeEventListener("keydown", alTeclear);
  });

  return (
    <div className="cocina">
      {offline && (
        <div className="band">
          <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
            <path d="M8 3v6M8 12.6v.1" />
            <circle cx="8" cy="8" r="6.6" />
          </svg>
          Sin conexión · la cola sigue en esta máquina
        </div>
      )}

      <div className="top">
        <span className="brand">
          Cocina
          <span>las comandas que ya salieron</span>
        </span>
        <span className="right">
          <button
            className={`net ${offline ? "off" : ""}`}
            type="button"
            onClick={() => setOffline((o) => !o)}
            aria-pressed={offline}
          >
            <i />
            {offline ? "Sin conexión" : "En línea"}
          </button>
          <span className="clock">
            {new Date().toLocaleTimeString("es-BO", { hour: "2-digit", minute: "2-digit", hour12: false })}
          </span>
        </span>
      </div>

      <div className="cols">
        {(["pendiente", "preparando", "pase"] as Columna[]).map((col) => (
          <section
            key={col}
            className={`col ${sobre === col ? "sobre" : ""}`}
            onDragOver={(ev) => {
              ev.preventDefault();
              setSobre(col);
            }}
            onDragLeave={() => setSobre((s) => (s === col ? null : s))}
            onDrop={(ev) => {
              ev.preventDefault();
              soltarEn(col);
            }}
          >
            <div className="col-cab">
              <b>{TITULOS[col]}</b>
              <span>{porColumna[col].length}</span>
            </div>

            <div className="pila">
              {porColumna[col].length === 0 && (
                <p className="vacio-col">
                  {col === "pendiente" ? "Nada esperando" : col === "preparando" ? "Nada en el fuego" : "Nada listo todavía"}
                </p>
              )}

              {porColumna[col].map((cuenta) => {
                const ls = activas(cuenta);
                const min = Math.min(...cuenta.lineas.filter((l) => l.enviada).map((l) => l.pedidaEn));
                const entregadas = cuenta.lineas.filter((l) => l.enviada && l.estado === "entregado");
                return (
                  <article
                    key={cuenta.id}
                    className={`card ${arrastrando === cuenta.id ? "arrastrando" : ""}`}
                    draggable
                    onDragStart={() => {
                      arrastrandoId.current = cuenta.id;
                      setArrastrando(cuenta.id);
                    }}
                    onDragEnd={() => {
                      arrastrandoId.current = null;
                      setArrastrando(null);
                      setSobre(null);
                    }}
                  >
                    <div className="card-cab">
                      <b>{cuenta.ref}</b>
                      {cuenta.mesero && <span className="min">{cuenta.mesero}</span>}
                      <span className="min">{minutos(min)} min</span>
                    </div>

                    {[...ls, ...entregadas].map((l) => (
                      <button
                        key={l.id}
                        className={`linea ${l.estado === "entregado" ? "entregada" : ""}`}
                        type="button"
                        aria-pressed={l.estado === "listo"}
                        disabled={l.estado === "entregado"}
                        onClick={() => tocarLinea(l)}
                      >
                        <span className="caja" aria-hidden="true">
                          {(l.estado === "listo" || l.estado === "entregado") && (
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M5 12.5l4.5 4.5L19 7" />
                            </svg>
                          )}
                        </span>
                        <span className="txt">
                          <span className="q">
                            <b>{l.cantidad}</b> {l.nombre}
                          </span>
                          {l.nota && (
                            <span className="nota">
                              <span className="flecha">↳</span>
                              {l.nota}
                            </span>
                          )}
                          {l.estado === "entregado" && <span className="entregado-lb">Entregado</span>}
                        </span>
                      </button>
                    ))}

                    {col === "pendiente" && (
                      <button className="empezar" type="button" onClick={() => empezar(porColumna.pendiente.indexOf(cuenta))}>
                        Empezar
                        {porColumna.pendiente.indexOf(cuenta) < 2 && (
                          <span className="tecla">{porColumna.pendiente.indexOf(cuenta) + 1}</span>
                        )}
                      </button>
                    )}
                  </article>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      <div className="pie">
        <span className={`falta ${falta === 0 ? "hecho" : ""}`}>
          {falta === 0 ? "Todo salió" : `Falta ${falta} de ${lineasActivas.length}`}
        </span>
        <span className="pista">
          <kbd>1</kbd> <kbd>2</kbd> toman la comanda · arrastrá una tarjeta para moverla entera
        </span>
      </div>
    </div>
  );
}
