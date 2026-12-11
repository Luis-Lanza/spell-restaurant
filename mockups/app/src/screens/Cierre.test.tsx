// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { DiaProvider } from "../domain/store";
import { Cierre } from "./Cierre";

afterEach(cleanup);
beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});

function montar() {
  return render(
    <DiaProvider>
      <MemoryRouter initialEntries={["/caja/cierre"]}>
        <Cierre />
      </MemoryRouter>
    </DiaProvider>,
  );
}

const contado = () => screen.getByLabelText("Efectivo contado") as HTMLInputElement;
const botonCerrar = () => screen.getByRole("button", { name: "Cerrar el día" }) as HTMLButtonElement;

describe("el cierre", () => {
  it("la resta sale de los pagos del día, no de un número escrito", () => {
    montar();
    // semilla: efectivo neto 1.440 · cambio 300 · gastos de caja 180 → esperado 1.560
    expect(screen.getByText("Bs 1.560")).toBeTruthy();
    expect(screen.getByText(/Efectivo Bs 1\.440 · QR Bs 1\.100/)).toBeTruthy();
  });

  it("sin contar no muestra diferencia ni deja cerrar", () => {
    montar();
    expect(screen.getByText("—")).toBeTruthy();
    expect(screen.getByText("Contá el efectivo para ver la diferencia.")).toBeTruthy();
    expect(botonCerrar().disabled).toBe(true);
  });

  it("cuadra justo cuando el contado es el esperado", async () => {
    const u = userEvent.setup();
    montar();
    await u.type(contado(), "1560");
    expect(screen.getByText("cuadra")).toBeTruthy();
    expect(botonCerrar().disabled).toBe(false);
  });

  it("un descuadre chico pide confirmar pero deja cerrar", async () => {
    const u = userEvent.setup();
    montar();
    await u.type(contado(), "1557");
    expect(screen.getByText("revisá")).toBeTruthy();
    expect(botonCerrar().disabled).toBe(false);
  });

  it("más de cinco pesos exige nota y no cierra sin ella", async () => {
    const u = userEvent.setup();
    montar();
    await u.type(contado(), "1540");
    expect(screen.getByText("descuadre")).toBeTruthy();
    expect(botonCerrar().disabled).toBe(true);

    await u.type(screen.getByLabelText("Nota obligatoria"), "faltó el vuelto de mesa 8");
    expect(botonCerrar().disabled).toBe(false);
    await u.click(botonCerrar());
    expect(screen.getByText(/el día está cerrado/i)).toBeTruthy();
  });

  it("la tabla de porciones cuenta exactamente los cuatro platos del mockup", () => {
    montar();
    const bloque = screen.getByText("Porciones del día").closest(".bloque") as HTMLElement;
    const filas = Array.from(bloque.querySelectorAll("tbody tr")).map((tr) =>
      Array.from(tr.querySelectorAll("td")).map((td) => td.textContent),
    );
    // design/mockups/05-cierre.html:252-259
    expect(filas).toEqual([
      ["Sopa de maní", "30", "24", "2", "4"],
      ["Chancho a la cruz", "40", "36", "0", "4"],
      ["Picante mixto", "20", "20", "0", "0"],
      ["Saice", "25", "21", "1", "3"],
    ]);
    // lo que ningún mockup cuenta no entra a la tabla
    expect(within(bloque).queryByText("Chicharrón de chancho")).toBeNull();
    expect(within(bloque).queryByText("Milanesa con papas")).toBeNull();
  });

  it("el conteo de insumos pide lo que queda y lo deja para mañana", async () => {
    const u = userEvent.setup();
    montar();
    await u.click(screen.getByRole("button", { name: /Contar insumos/ }));

    expect(screen.getByText("Contar insumos")).toBeTruthy();
    const hielo = screen.getByLabelText("Lo que queda de Hielo") as HTMLInputElement;
    await u.clear(hielo);
    await u.type(hielo, "0,5");
    expect(screen.getByText(/se usaron 1,5 kg/)).toBeTruthy();

    await u.click(screen.getByRole("button", { name: "Guardar conteo" }));
    expect(screen.queryByText("Contar insumos")).toBeNull();
    expect(screen.getByText(/insumos contados \(4\)/)).toBeTruthy();
    expect(screen.getByText(/quedan 0,5 kg/)).toBeTruthy();
  });

  it("el cierre no se bloquea por plata: se bloquea por la nota que falta", async () => {
    const u = userEvent.setup();
    montar();
    await u.type(contado(), "1000");
    expect(botonCerrar().disabled).toBe(true);
    await u.type(screen.getByLabelText("Nota obligatoria"), "se pagó un gasto de bolsillo");
    expect(botonCerrar().disabled).toBe(false);
  });
});
