import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDia } from "../domain/store";
import { dinero, totalCuenta, type Cuenta } from "../domain/types";
import "./cobro.css";

type Medio = "efectivo" | "qr" | "mixto";

const minutos = (desde: number) => Math.max(0, Math.round((Date.now() - desde) / 60000));
const numero = (v: string) => {
  const n = Number(v.replace(/[^\d.,]/g, "").replace(",", "."));
  return Number.isFinite(n) ? n : 0;
};

export function Cobro() {
  const { dia, despachar } = useDia();
  const navegar = useNavigate();

  const cuentas = useMemo(
    () =>
      [...dia.cuentas].sort((a, b) => {
        if (a.pidioCuenta !== b.pidioCuenta) return a.pidioCuenta ? -1 : 1;
        return a.abiertaEn - b.abiertaEn;
      }),
    [dia.cuentas],
  );

  const [elegida, setElegida] = useState<string | null>(cuentas[0]?.id ?? null);
  const [medio, setMedio] = useState<Medio>("efectivo");
  const [con, setCon] = useState("");
  const [efectivoMixto, setEfectivoMixto] = useState("");
  const [qrMixto, setQrMixto] = useState("");
  const [qrLlego, setQrLlego] = useState(false);
  const [fiado, setFiado] = useState(false);
  const [nombre, setNombre] = useState("");
  const [aviso, setAviso] = useState("");
  const temporizador = useRef<number | undefined>(undefined);

  const cuenta = cuentas.find((c) => c.id === elegida) ?? null;
  const total = cuenta ? totalCuenta(cuenta) : 0;

  // Elegir otra cuenta arranca el cobro de cero: no se arrastra el monto anterior.
  const elegir = (c: Cuenta) => {
    setElegida(c.id);
    setCon("");
    setEfectivoMixto("");
    setQrMixto("");
    setQrLlego(false);
    setFiado(false);
    setNombre("");
    setAviso("");
  };

  const decir = (m: string) => {
    setAviso(m);
    window.clearTimeout(temporizador.current);
    temporizador.current = window.setTimeout(() => setAviso(""), 3000);
  };

  const entregado = numero(con);
  const vuelto = entregado - total;
  const sumaMixto = numero(efectivoMixto) + numero(qrMixto);
  const diferencia = total - sumaMixto;

  const puede =
    cuenta !== null &&
    total > 0 &&
    (medio === "efectivo"
      ? entregado >= total
      : medio === "qr"
        ? qrLlego
        : sumaMixto === total && (numero(qrMixto) === 0 || qrLlego));

  const cobrar = () => {
    if (!cuenta || !puede) return;
    const ef = medio === "efectivo" ? entregado : medio === "mixto" ? numero(efectivoMixto) : 0;
    const qr = medio === "qr" ? total : medio === "mixto" ? numero(qrMixto) : 0;
    const cambio = medio === "efectivo" ? Math.max(0, entregado - total) : 0;

    despachar({
      tipo: "cobrar",
      cuentaId: cuenta.id,
      medio,
      efectivo: ef,
      qr,
      vuelto: cambio,
    });

    decir(
      `${cuenta.ref} cobrada: ${dinero(total)}${cambio > 0 ? ` · vuelto ${dinero(cambio)}` : ""}. Mesa libre.`,
    );

    const siguiente = cuentas.find((c) => c.id !== cuenta.id);
    setElegida(siguiente?.id ?? null);
    setCon("");
    setEfectivoMixto("");
    setQrMixto("");
    setQrLlego(false);
    setFiado(false);
    setNombre("");
  };

  const cerrarFiado = () => {
    if (!cuenta || !nombre.trim()) {
      setAviso("Ponele el nombre de quién debe.");
      return;
    }
    despachar({ tipo: "fiar", cuentaId: cuenta.id, nombre });
    decir(`${cuenta.ref} quedó fiada a nombre de ${nombre.trim()}`);
    const siguiente = cuentas.find((c) => c.id !== cuenta.id);
    setElegida(siguiente?.id ?? null);
    setFiado(false);
    setNombre("");
  };

  useEffect(() => {
    const alTeclear = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") navegar("/");
    };
    window.addEventListener("keydown", alTeclear);
    return () => window.removeEventListener("keydown", alTeclear);
  }, [navegar]);

  return (
    <div className="cobro">
      <div className="top">
        <span className="brand">
          Caja
          <span>cobrar y liberar la mesa</span>
        </span>
        <span className="right">
          <button className="ir-cierre" type="button" onClick={() => navegar("/caja/cierre")}>
            Cierre del día →
          </button>
        </span>
      </div>

      <div className="cols">
        {/* ---------- cuentas abiertas ---------- */}
        <section className="panel">
          <div className="cab">
            <b>Cuentas abiertas</b>
            <span>{cuentas.length}</span>
          </div>
          <div className="lista">
            {cuentas.length === 0 && (
              <div className="vacio">
                <b>No quedan cuentas</b>
                <span>El día está cobrado. Andá al cierre.</span>
              </div>
            )}
            {cuentas.map((c) => (
              <button
                key={c.id}
                className="cuenta"
                type="button"
                aria-current={c.id === elegida}
                onClick={() => elegir(c)}
              >
                <span className="izq">
                  <span className="ref">{c.ref}</span>
                  <span className="meta">
                    {minutos(c.abiertaEn)} min · {c.mesero}
                    {c.pidioCuenta ? " · pidió la cuenta" : ""}
                  </span>
                </span>
                <span className="monto">{dinero(totalCuenta(c))}</span>
              </button>
            ))}
          </div>
        </section>

        {/* ---------- la cuenta elegida ---------- */}
        <section className="panel">
          {cuenta ? (
            <>
              <div className="cab">
                <b>{cuenta.ref}</b>
                <span>
                  {cuenta.mesero}
                  {cuenta.nombre ? ` · ${cuenta.nombre}` : ""}
                </span>
              </div>
              <div className="detalle">
                {cuenta.lineas.map((l) => (
                  <div key={l.id}>
                    <div className="ln">
                      <span className="q">{l.cantidad}</span>
                      <span className="n">{l.nombre}</span>
                      <span className="p">{dinero(l.precio * l.cantidad)}</span>
                    </div>
                    {l.nota && (
                      <span className="nota">
                        <span className="flecha">↳</span>
                        {l.nota}
                      </span>
                    )}
                  </div>
                ))}
              </div>
              <div className="total">
                <span>Total</span>
                <b>{dinero(total)}</b>
              </div>
            </>
          ) : (
            <div className="vacio">
              <b>Elegí una cuenta</b>
              <span>Las cuentas abiertas están a la izquierda.</span>
            </div>
          )}
        </section>

        {/* ---------- el cobro ---------- */}
        <section className="panel">
          <div className="cab">
            <b>Cómo paga</b>
          </div>

          <div className="medios" role="tablist">
            {(["efectivo", "qr", "mixto"] as Medio[]).map((m) => (
              <button
                key={m}
                className="medio"
                role="tab"
                type="button"
                aria-selected={medio === m}
                onClick={() => {
                  setMedio(m);
                  setAviso("");
                }}
              >
                {m === "efectivo" ? "Efectivo" : m === "qr" ? "QR" : "Mixto"}
              </button>
            ))}
          </div>

          <div className="cuerpo-cobro">
            {medio === "efectivo" && (
              <>
                <div className="campo">
                  <label htmlFor="con">Paga con</label>
                  <input
                    id="con"
                    type="text"
                    inputMode="decimal"
                    placeholder="Bs"
                    value={con}
                    onChange={(ev) => setCon(ev.target.value)}
                  />
                </div>
                <div className="atajos">
                  <button className="atajo" type="button" onClick={() => setCon(String(total))}>
                    Justo
                  </button>
                  <button className="atajo" type="button" onClick={() => setCon("400")}>
                    Bs 400
                  </button>
                  <button className="atajo" type="button" onClick={() => setCon("500")}>
                    Bs 500
                  </button>
                </div>
                {entregado > 0 && (
                  <div className={`cuenta-cobro ${vuelto >= 0 ? "vuelto" : "falta"}`}>
                    <span>{vuelto >= 0 ? "Vuelto" : "Faltan"}</span>
                    <b>{dinero(Math.abs(vuelto))}</b>
                  </div>
                )}
              </>
            )}

            {medio === "qr" && (
              <button
                className="cheque"
                type="button"
                aria-pressed={qrLlego}
                onClick={() => setQrLlego((v) => !v)}
              >
                <span className="caja" aria-hidden="true">
                  {qrLlego && (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M5 12.5l4.5 4.5L19 7" />
                    </svg>
                  )}
                </span>
                <span className="txt">
                  El pago ya llegó a mi cuenta
                  <br />
                  <span className="meta" style={{ fontSize: 13, fontWeight: 600, color: "var(--ink-soft)" }}>
                    La app no verifica nada: lo confirmás vos.
                  </span>
                </span>
              </button>
            )}

            {medio === "mixto" && (
              <>
                <div className="campo">
                  <label htmlFor="ef">En efectivo</label>
                  <input
                    id="ef"
                    type="text"
                    inputMode="decimal"
                    placeholder="Bs"
                    value={efectivoMixto}
                    onChange={(ev) => setEfectivoMixto(ev.target.value)}
                  />
                </div>
                <div className="campo">
                  <label htmlFor="qr">Por QR</label>
                  <input
                    id="qr"
                    type="text"
                    inputMode="decimal"
                    placeholder="Bs"
                    value={qrMixto}
                    onChange={(ev) => setQrMixto(ev.target.value)}
                  />
                </div>
                {numero(efectivoMixto) + numero(qrMixto) > 0 && (
                  <div className={`cuenta-cobro ${diferencia === 0 ? "suma" : "falta"}`}>
                    <span>{diferencia === 0 ? "Suma justo" : diferencia > 0 ? "Faltan" : "Sobran"}</span>
                    <b>{dinero(Math.abs(diferencia))}</b>
                  </div>
                )}
                {numero(qrMixto) > 0 && (
                  <button className="cheque" type="button" aria-pressed={qrLlego} onClick={() => setQrLlego((v) => !v)}>
                    <span className="caja" aria-hidden="true">
                      {qrLlego && (
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M5 12.5l4.5 4.5L19 7" />
                        </svg>
                      )}
                    </span>
                    <span className="txt">La parte del QR ya llegó</span>
                  </button>
                )}
              </>
            )}

            {fiado && (
              <div className="campo">
                <label htmlFor="debe">¿Quién debe?</label>
                <input
                  id="debe"
                  type="text"
                  placeholder="Nombre"
                  value={nombre}
                  autoFocus
                  onChange={(ev) => setNombre(ev.target.value)}
                  onKeyDown={(ev) => {
                    if (ev.key === "Enter") cerrarFiado();
                  }}
                />
              </div>
            )}
          </div>

          <div className="pie">
            {fiado ? (
              <>
                <button className="btn" type="button" onClick={cerrarFiado}>
                  Cerrar como fiado
                </button>
                <button className="link" type="button" onClick={() => setFiado(false)}>
                  Volver al cobro
                </button>
              </>
            ) : (
              <>
                <button className="btn" type="button" disabled={!puede} onClick={cobrar}>
                  Cobrar y liberar mesa
                </button>
                <button className="link" type="button" onClick={() => setFiado(true)} disabled={!cuenta}>
                  Cerró sin pago (fiado)
                </button>
              </>
            )}
          </div>
        </section>
      </div>

      <div className={`toast ${aviso ? "on" : ""}`} role="status" aria-live="polite">
        {aviso}
      </div>
    </div>
  );
}
