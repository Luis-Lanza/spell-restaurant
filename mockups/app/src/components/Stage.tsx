import { useEffect, useState, type ReactNode } from "react";

type Props = {
  width: number;
  height: number;
  children: ReactNode;
};

/**
 * Dibuja el artboard a su tamaño nativo y lo escala uniforme para que entre
 * en la ventana. No recompone: la demo se ve igual que el mockup, sea cual
 * sea la pantalla donde se abra.
 */
export function Stage({ width, height, children }: Props) {
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const fit = () => {
      const margen = 48;
      const s = Math.min(
        (window.innerWidth - margen) / width,
        (window.innerHeight - margen) / height,
        1,
      );
      setScale(s > 0.2 ? s : 0.2);
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [width, height]);

  return (
    <div className="stage">
      <div
        className="board"
        style={{ width, height, transform: `scale(${scale})` }}
      >
        {children}
      </div>
    </div>
  );
}
