import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useDia } from "../domain/store";
import { animar } from "./animar";

/**
 * Chrome de la demo, fuera del artboard.
 *
 * No es parte del producto: en el restaurante nadie "sale" de la cocina ni
 * reinicia el día a mitad del servicio. Está acá para que quien presenta pueda
 * volver a la portada con el mouse y, si la demo se desordena, dejar el día
 * como nuevo sin caminar el cierre (que en un día desordenado pide nota de
 * descuadre). Reiniciar nunca es un click ciego: primero pregunta.
 */
export function SalirDemo() {
  const { pathname } = useLocation();
  const navegar = useNavigate();
  const { despachar } = useDia();

  const [confirmando, setConfirmando] = useState(false);
  const pregunta = useRef<HTMLSpanElement>(null);
  const reiniciar = useRef<HTMLButtonElement>(null);
  const devolverFoco = useRef(false);

  const volver = () => {
    setConfirmando(false);
    navegar("/");
  };

  const pedirConfirmacion = () => setConfirmando(true);

  const cancelar = () => {
    devolverFoco.current = true;
    setConfirmando(false);
  };

  const reiniciarDia = () => {
    despachar({ tipo: "reiniciar" });
    volver();
  };

  // Escape cancela la confirmación antes que nada: las pantallas también
  // escuchan Escape para volver a la portada, y acá el chrome manda.
  useEffect(() => {
    if (!confirmando) return;
    const alTeclear = (ev: KeyboardEvent) => {
      if (ev.key !== "Escape") return;
      ev.stopPropagation();
      cancelar();
    };
    window.addEventListener("keydown", alTeclear, true);
    return () => window.removeEventListener("keydown", alTeclear, true);
  }, [confirmando]);

  // El paso de "un botón" a "pregunta" se anuncia y se ve: el mismo control ya
  // no hace lo mismo, y quien mira tiene que notarlo sin adivinar.
  useEffect(() => {
    if (confirmando) {
      animar(pregunta.current, [{ opacity: 0 }, { opacity: 1 }], { duration: 120, easing: "linear" });
      return;
    }
    if (devolverFoco.current) {
      devolverFoco.current = false;
      reiniciar.current?.focus();
    }
  }, [confirmando]);

  if (pathname === "/") return null;

  return (
    <div className="salir-demo">
      <button type="button" onClick={volver} title="Volver a la portada">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M14 6l-6 6 6 6" />
        </svg>
        Portada
        <kbd>Esc</kbd>
      </button>

      <span className="salir-demo-pregunta" aria-live="polite" ref={pregunta}>
        {confirmando ? "¿Reiniciar el día? Se pierde lo cargado hoy" : null}
      </span>

      {confirmando ? (
        <>
          <button className="salir-demo-si" type="button" onClick={reiniciarDia}>
            Sí, reiniciar
          </button>
          <button type="button" onClick={cancelar} autoFocus>
            No
          </button>
        </>
      ) : (
        <button type="button" ref={reiniciar} onClick={pedirConfirmacion}>
          Reiniciar el día
        </button>
      )}
    </div>
  );
}
