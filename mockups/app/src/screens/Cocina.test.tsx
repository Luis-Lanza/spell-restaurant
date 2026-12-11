// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { DiaProvider } from "../domain/store";
import { Cocina } from "./Cocina";

afterEach(cleanup);
beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});

function montar() {
  return render(
    <DiaProvider>
      <MemoryRouter initialEntries={["/cocina"]}>
        <Cocina />
      </MemoryRouter>
    </DiaProvider>,
  );
}

/** 0 pendiente · 1 preparando · 2 pase */
const col = (i: number) => document.querySelectorAll<HTMLElement>("section.col")[i];
const dentro = (i: number, plato: string) =>
  Array.from(col(i).querySelectorAll<HTMLButtonElement>(".linea")).find((b) =>
    b.textContent?.includes(plato),
  )!;
const lineasDe = (i: number) => Array.from(col(i).querySelectorAll<HTMLButtonElement>(".linea"));

describe("la cocina", () => {
  it("reparte las comandas según el estado de sus platos", () => {
    montar();
    expect(col(0).textContent).toContain("Mesa 3");
    expect(col(0).textContent).toContain("#L1");
    expect(col(1).textContent).toContain("Nada en el fuego");
    expect(col(2).textContent).toContain("Mesa 4");
    expect(col(2).textContent).toContain("Mesa 6");
  });

  it("tilde un plato y lo destilda", async () => {
    const u = userEvent.setup();
    montar();
    expect(dentro(0, "Saice").getAttribute("aria-pressed")).toBe("false");
    await u.click(dentro(0, "Saice"));
    // al tildarlo la comanda se mueve: el plato ahora vive en Preparando
    expect(dentro(1, "Saice").getAttribute("aria-pressed")).toBe("true");
    await u.click(dentro(1, "Saice"));
    expect(dentro(0, "Saice").getAttribute("aria-pressed")).toBe("false");
  });

  it("la comanda pasa a preparando cuando sale un plato", async () => {
    const u = userEvent.setup();
    montar();
    await u.click(dentro(0, "Saice"));
    expect(col(1).textContent).toContain("Mesa 3");
    expect(col(0).textContent).not.toContain("Mesa 3");
  });

  it("un plato entregado está bloqueado y no se puede destildar", () => {
    montar();
    const entregados = Array.from(document.querySelectorAll<HTMLButtonElement>(".linea.entregada"));
    expect(entregados.length).toBeGreaterThan(0);
    for (const e of entregados) {
      expect(e.disabled).toBe(true);
      expect(e.querySelector(".entregado-lb")).toBeTruthy();
    }
  });

  it("cuenta lo que falta y avisa cuando está todo", async () => {
    const u = userEvent.setup();
    montar();
    expect(screen.getByText(/Falta \d+ de \d+/)).toBeTruthy();

    let guard = 0;
    while (!screen.queryByText("Todo salió") && guard < 20) {
      const objetivo = Array.from(document.querySelectorAll<HTMLButtonElement>(".linea")).find(
        (b) => b.getAttribute("aria-pressed") === "false" && !b.disabled,
      );
      if (!objetivo) break;
      await u.click(objetivo);
      guard += 1;
    }
    expect(screen.getByText("Todo salió")).toBeTruthy();
  });

  it("las teclas 1 y 2 toman la comanda pendiente", async () => {
    const u = userEvent.setup();
    montar();
    expect(lineasDe(1)).toHaveLength(0);
    await u.keyboard("1");
    expect(col(1).textContent).toContain("Mesa 3");
  });

  it("arrastrar a pase tildea la comanda entera", async () => {
    montar();
    const tarjeta = col(0).querySelector("article.card")!;
    const data = { setData: () => {}, getData: () => "", effectAllowed: "" };
    tarjeta.dispatchEvent(new Event("dragstart", { bubbles: true }));
    const pase = col(2);
    pase.dispatchEvent(new Event("dragover", { bubbles: true, cancelable: true }));
    const soltar = new Event("drop", { bubbles: true, cancelable: true });
    Object.assign(soltar, { dataTransfer: data });
    pase.dispatchEvent(soltar);
    await new Promise((r) => setTimeout(r, 0));
    expect(col(2).textContent).toContain("Mesa 3");
    expect(col(0).textContent).not.toContain("Mesa 3");
  });
});
