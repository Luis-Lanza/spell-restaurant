import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { animar, EASE } from "../components/animar";
import { fijarModo } from "../domain/sesion";
import "./portada.css";

const dia = new Date();
const FECHA = `${dia.toLocaleDateString("es-BO", { weekday: "long" })} ${dia.getDate()} de ${dia.toLocaleDateString("es-BO", { month: "long" })}`;
const HORA = dia.toLocaleTimeString("es-BO", { hour: "2-digit", minute: "2-digit", hour12: false });


export function Portada() {
  const navegar = useNavigate();
  const [enPin, setEnPin] = useState(false);
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");

  const logo = useRef<HTMLHeadingElement>(null);
  const regla = useRef<HTMLSpanElement>(null);
  const bajada = useRef<HTMLParagraphElement>(null);
  const entrada = useRef<HTMLElement>(null);
  const pinRef = useRef<HTMLDivElement>(null);

  // La marca entra una sola vez. Nada en loop, nada arriba de 320 ms.
  useEffect(() => {
    animar(
      logo.current,
      [
        { opacity: 0, transform: "translateY(16px)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: 280, easing: EASE, fill: "backwards" },
    );
    animar(regla.current, [{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], {
      duration: 280,
      delay: 90,
      easing: EASE,
      fill: "backwards",
    });
    animar(bajada.current, [{ opacity: 0 }, { opacity: 1 }], {
      duration: 280,
      delay: 160,
      easing: "ease-out",
      fill: "backwards",
    });
    animar(
      entrada.current,
      [
        { opacity: 0, transform: "translateX(10px)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: 240, delay: 80, easing: EASE, fill: "backwards" },
    );
  }, []);

  useEffect(() => {
    if (!enPin) return;
    setPin("");
    setError("");
    animar(
      pinRef.current,
      [
        { opacity: 0, transform: "translateY(8px)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: 180, easing: EASE },
    );
  }, [enPin]);

  const entrarCocina = () => {
    fijarModo("cocina");
    navegar("/cocina");
  };

  const entrarCaja = () => {
    if (pin.length < 4) {
      setError("Faltan dígitos: el PIN tiene 4.");
      return;
    }
    fijarModo("caja");
    navegar("/caja");
  };

  const tecla = (d: string) => {
    setError("");
    const siguiente = (pin + d).slice(0, 4);
    setPin(siguiente);
    if (siguiente.length === 4) {
      fijarModo("caja");
      navegar("/caja");
    }
  };

  const borrar = () => {
    setError("");
    setPin((p) => p.slice(0, -1));
  };

  useEffect(() => {
    const alTeclear = (ev: KeyboardEvent) => {
      if (!enPin) {
        if (ev.key === "1") entrarCocina();
        if (ev.key === "2") setEnPin(true);
        return;
      }
      if (ev.key === "Escape") {
        setEnPin(false);
        return;
      }
      if (ev.key === "Backspace") {
        ev.preventDefault();
        borrar();
        return;
      }
      if (ev.key === "Enter") {
        entrarCaja();
        return;
      }
      if (/^[0-9]$/.test(ev.key)) tecla(ev.key);
    };
    window.addEventListener("keydown", alTeclear);
    return () => window.removeEventListener("keydown", alTeclear);
  });

  return (
    <div className="portada">
      <section className="marca">
        <div className="marca-top">
          <span className="marca-eyebrow">Cocina chaqueña</span>
          <span className="marca-net">
            <i />
            En línea
          </span>
        </div>

        <div className="marca-medio">
          <h1 className="logo" ref={logo} aria-label="La Casa del Chaqueño">
            <span className="logo-chico">La Casa del</span>
            <span className="logo-grande">Chaqueño</span>
          </h1>
          <span className="regla" ref={regla} />
          <p className="bajada" ref={bajada}>
            El menú del día, la comanda y la caja en un solo lugar.
          </p>
        </div>

        <div className="marca-pie">Yacuiba · Tarija</div>
      </section>

      <section className="entrada" ref={entrada}>
        <div className="entrada-top">
          <span className="fecha">{FECHA}</span>
          <span className="hora">{HORA}</span>
        </div>

        <div className="cuerpo">
          {!enPin ? (
            <div>
              <h2>¿Cómo entrás?</h2>
              <p className="ayuda">
                La laptop es la misma. El modo decide qué se ve y qué se puede tocar.
              </p>

              <button className="modo" type="button" onClick={entrarCocina}>
                <span className="modo-txt">
                  <b>Cocina</b>
                  <span>Pantalla completa · teclas 1 y 2</span>
                </span>
                <span className="modo-tecla">1</span>
              </button>

              <button className="modo" type="button" onClick={() => setEnPin(true)}>
                <span className="modo-txt">
                  <b>Caja</b>
                  <span>Con PIN · cobrar y cerrar el día</span>
                </span>
                <span className="modo-tecla">2</span>
              </button>
            </div>
          ) : (
            <div className="pin" ref={pinRef}>
              <button className="volver" type="button" onClick={() => setEnPin(false)}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M14 6l-6 6 6 6" />
                </svg>
                Volver
              </button>
              <h2>PIN de caja</h2>
              <p className="ayuda">Cuatro dígitos. La caja no se abre con la pantalla sola.</p>

              <div className="puntos" aria-hidden="true">
                {[0, 1, 2, 3].map((i) => (
                  <i key={i} className={i < pin.length ? "on" : ""} />
                ))}
              </div>
              <p className="err">{error || "\u00a0"}</p>

              <div className="teclado">
                {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((n) => (
                  <button key={n} className="tk" type="button" onClick={() => tecla(n)}>
                    {n}
                  </button>
                ))}
                <button className="tk acc borrar" type="button" onClick={borrar} aria-label="Borrar el último dígito" title="Borrar">
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M21 5H9L3 12l6 7h12z" />
                    <path d="M12 9.5l5 5M17 9.5l-5 5" />
                  </svg>
                </button>
                <button className="tk" type="button" onClick={() => tecla("0")}>
                  0
                </button>
                <button className="tk acc ok" type="button" onClick={entrarCaja} aria-label="Entrar con el PIN" title="Entrar">
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M4.5 12.5l5 5 10-11" />
                  </svg>
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
