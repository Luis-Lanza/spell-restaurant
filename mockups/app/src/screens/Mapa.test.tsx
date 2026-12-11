// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { DiaProvider } from "../domain/store";
import { seedDia } from "../domain/seed";
import { Mapa } from "./Mapa";

const CLAVE = "casa-chaqueno/dia-v1";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});
beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});

function montar() {
  return render(
    <DiaProvider>
      <MemoryRouter initialEntries={["/mesas"]}>
        <Routes>
          <Route path="/" element={<p>portada</p>} />
          <Route path="/mesas" element={<Mapa />} />
          <Route path="/mesas/:id" element={<p>comanda</p>} />
        </Routes>
      </MemoryRouter>
    </DiaProvider>,
  );
}

/** La tarjeta de una mesa, encontrada por su número grande. */
function tarjeta(n: number): HTMLElement {
  const numero = screen.getAllByText(String(n)).find((el) => el.className === "big");
  expect(numero).toBeTruthy();
  return numero!.closest("button") as HTMLElement;
}

describe("el mapa", () => {
  it("muestra las ocho mesas y el saldo de las que están abiertas", () => {
    montar();
    for (let n = 1; n <= 8; n++) {
      expect(tarjeta(n)).toBeTruthy();
    }
    expect(screen.getByText("3 abiertas")).toBeTruthy();
    expect(screen.getAllByText("Libre")).toHaveLength(5);
  });

  it("el resumen dice la venta del día con su «hoy» y el sello de agotados", () => {
    montar();
    expect(screen.getByText("3 abiertas")).toBeTruthy();
    expect(screen.getByText("Bs 2.540")).toBeTruthy();
    expect(screen.getByText("hoy")).toBeTruthy();
    // en la semilla solo el picante mixto queda sin porciones
    expect(screen.getByText("1 AGOTADO")).toBeTruthy();
  });

  it("no muestra el sello de agotados cuando no falta ningún plato", () => {
    const dia = seedDia();
    dia.platos = dia.platos.map((p) => (p.id === "picante-mixto" ? { ...p, inicial: 0 } : p));
    localStorage.setItem(CLAVE, JSON.stringify(dia));

    montar();

    expect(screen.getByText("3 abiertas")).toBeTruthy();
    expect(screen.queryByText(/AGOTADO/)).toBeNull();
  });

  it("el sello de listos lleva su tilde y el número en singular o plural", () => {
    montar();
    // la mesa 4 tiene dos líneas listas y la 6 una
    expect(within(tarjeta(4)).getByText("✓ 2 LISTOS")).toBeTruthy();
    expect(within(tarjeta(6)).getByText("✓ 1 LISTO")).toBeTruthy();
  });

  it("la tarjeta por cobrar dice «Por cobrar» y el tiempo, sin el mesero", () => {
    montar();
    const m6 = tarjeta(6);
    expect(within(m6).getByText(/^Por cobrar · \d+ min$/)).toBeTruthy();
    expect(within(m6).queryByText(/Ana/)).toBeNull();
  });

  it("pasada la hora, el tiempo se lee «1 h 12 min»", () => {
    const ahora = new Date("2026-01-15T20:00:00-04:00").getTime();
    vi.useFakeTimers();
    vi.setSystemTime(ahora);

    const dia = seedDia();
    dia.cuentas = dia.cuentas.map((c) => (c.id === "m6" ? { ...c, abiertaEn: ahora - 72 * 60_000 } : c));
    localStorage.setItem(CLAVE, JSON.stringify(dia));

    montar();

    expect(within(tarjeta(6)).getByText("Por cobrar · 1 h 12 min")).toBeTruthy();
  });

  it("el segmentado marca la pestaña activa y cambiar de pestaña cambia el resumen", async () => {
    const u = userEvent.setup();
    montar();
    const mesas = screen.getByRole("tab", { name: "Mesas" });
    const llevar = screen.getByRole("tab", { name: "Para llevar" });

    expect(mesas.getAttribute("aria-selected")).toBe("true");
    expect(llevar.getAttribute("aria-selected")).toBe("false");

    await u.click(llevar);

    expect(llevar.getAttribute("aria-selected")).toBe("true");
    expect(mesas.getAttribute("aria-selected")).toBe("false");
    expect(screen.getByText("2 cuentas")).toBeTruthy();
    expect(screen.queryByText("3 abiertas")).toBeNull();
  });

  it("tocar una mesa libre abre la cuenta y lleva a la comanda", async () => {
    const u = userEvent.setup();
    montar();
    const libre = screen
      .getAllByRole("button")
      .find((b) => b.className.includes("mesa") && within(b).queryByText("Libre"));
    expect(libre).toBeTruthy();
    await u.click(libre!);
    expect(await screen.findByText("comanda")).toBeTruthy();
  });

  it("tocar una mesa ocupada abre su comanda", async () => {
    const u = userEvent.setup();
    montar();
    await u.click(tarjeta(3));
    expect(await screen.findByText("comanda")).toBeTruthy();
  });

  it("una mesa con platos listos abre la hoja del pase", async () => {
    const u = userEvent.setup();
    montar();
    await u.click(tarjeta(4));
    expect(await screen.findByText("En el pase")).toBeTruthy();
    expect(screen.getByText("Chancho a la cruz")).toBeTruthy();
  });

  it("la hoja del pase escribe la cantidad de cada línea con su «×»", async () => {
    const u = userEvent.setup();
    montar();
    await u.click(tarjeta(4));

    const hoja = await screen.findByRole("dialog", { name: "Platos listos" });
    // la mesa 4 lleva dos chanchos y una coca en el pase
    const chancho = within(hoja).getByText("Chancho a la cruz").closest(".sh-ln") as HTMLElement;
    expect(chancho.textContent).toBe("2×Chancho a la cruz");
    const coca = within(hoja).getByText("Coca-Cola 2 L").closest(".sh-ln") as HTMLElement;
    expect(coca.textContent).toBe("1×Coca-Cola 2 L");
  });

  it("Ya los llevé apaga el sello de la mesa", async () => {
    const u = userEvent.setup();
    montar();
    await u.click(tarjeta(4));
    await u.click(await screen.findByText("Ya los llevé"));
    await waitFor(() => expect(screen.queryByText("✓ 2 LISTOS")).toBeNull());
  });

  it("la pestaña Para llevar muestra sus cuentas", async () => {
    const u = userEvent.setup();
    montar();
    await u.click(screen.getByRole("tab", { name: "Para llevar" }));
    expect(await screen.findByText("#L1")).toBeTruthy();
    expect(screen.getByText("#L2")).toBeTruthy();
    expect(screen.getByText("2 cuentas")).toBeTruthy();
  });
});
