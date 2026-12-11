// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "./App";
import { fijarModo } from "./domain/sesion";

/**
 * El recorrido completo, como lo haría una persona con el mouse:
 * portada → PIN → cobrar una mesa → cierre → cerrar el día → día nuevo.
 */
afterEach(cleanup);
beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  window.history.pushState({}, "", "/");
});

const irA = (ruta: string) => window.history.pushState({}, "", ruta);

describe("el recorrido de la demo", () => {
  it("de la portada al día cerrado, con los datos del día viajando entre pantallas", async () => {
    const u = userEvent.setup();
    render(<App />);

    // 1 · portada: la caja pide PIN
    expect(screen.getByText("¿Cómo entrás?")).toBeTruthy();
    await u.click(screen.getByText("Caja"));
    for (const d of ["1", "2", "3", "4"]) {
      await u.click(screen.getByRole("button", { name: d }));
    }
    expect(await screen.findByText("Cuentas abiertas")).toBeTruthy();

    // 2 · cobro: la cuenta elegida es la que pidió la cuenta, y se cobra
    expect(screen.getAllByText("Mesa 6").length).toBeGreaterThan(0);
    await u.click(screen.getByRole("button", { name: "Justo" }));
    await u.click(screen.getByRole("button", { name: "Cobrar y liberar mesa" }));
    expect(screen.getByText(/Mesa 6 cobrada/)).toBeTruthy();

    // 3 · el cierre lee lo que se acaba de cobrar
    await u.click(screen.getByRole("button", { name: /Cierre del día/ }));
    expect(await screen.findByText("Total vendido hoy")).toBeTruthy();
    const esperado = document.querySelector(".fila.esperado .v")!.textContent!;
    expect(esperado).toMatch(/Bs /);

    // 4 · sin contar no cierra; con descuadre pide nota
    const cerrar = () => screen.getByRole("button", { name: "Cerrar el día" }) as HTMLButtonElement;
    expect(cerrar().disabled).toBe(true);

    await u.type(screen.getByLabelText("Efectivo contado"), "100");
    expect(screen.getByText("descuadre")).toBeTruthy();
    expect(cerrar().disabled).toBe(true);

    await u.type(screen.getByLabelText("Nota obligatoria"), "faltó plata del vuelto");
    expect(cerrar().disabled).toBe(false);
    await u.click(cerrar());

    // 5 · el día queda cerrado y se puede empezar de nuevo
    expect(await screen.findByText("cerrado")).toBeTruthy();
    await u.click(screen.getByRole("button", { name: /Empezar un día nuevo/ }));

    await waitFor(() => expect(screen.getByText("¿Cómo entrás?")).toBeTruthy());
    // el día nuevo vuelve a tener sus cinco cuentas abiertas
    await u.click(screen.getByText("Caja"));
    for (const d of ["1", "2", "3", "4"]) {
      await u.click(screen.getByRole("button", { name: d }));
    }
    await waitFor(() => expect(screen.getAllByText("Mesa 6").length).toBeGreaterThan(0));
  });

  it("la salida con mouse aparece en toda pantalla menos en la portada", async () => {
    irA("/cocina");
    render(<App />);
    const salir = await screen.findByRole("button", { name: /Portada/ });
    expect(salir).toBeTruthy();
  });

  it("la salida devuelve a la portada", async () => {
    const u = userEvent.setup();
    irA("/preparacion");
    render(<App />);
    await u.click(await screen.findByRole("button", { name: /Portada/ }));
    expect(await screen.findByText("¿Cómo entrás?")).toBeTruthy();
  });

  it("el día sobrevive a un refresh del navegador", async () => {
    const u = userEvent.setup();
    fijarModo("caja");
    irA("/caja");
    const primera = render(<App />);
    await u.click(await screen.findByRole("button", { name: "Justo" }));
    await u.click(screen.getByRole("button", { name: "Cobrar y liberar mesa" }));
    expect(screen.getByText(/Mesa 6 cobrada/)).toBeTruthy();

    // se cierra la pestaña y se vuelve a abrir: el día sigue donde estaba
    primera.unmount();
    irA("/caja");
    render(<App />);
    await waitFor(() => expect(screen.queryAllByText("Mesa 6")).toHaveLength(0));
    expect(screen.getAllByText("Mesa 4").length).toBeGreaterThan(0);
  });

  it("el mapa no pierde plata al abrir una mesa libre y la comanda llega a cocina", async () => {
    const u = userEvent.setup();
    irA("/mesas");
    render(<App />);
    expect(await screen.findByText("3 abiertas")).toBeTruthy();

    const libre = screen.getAllByRole("button").find((b) => b.className.includes("mesa") && b.textContent?.includes("Libre"));
    await u.click(libre!);
    expect(await screen.findByText("Mesa 1")).toBeTruthy();
    // la cuenta recién abierta está vacía y su pie lo dice
    expect(screen.getByText("Sin platos todavía")).toBeTruthy();

    // elegir → notas → enviar → volver al mapa, sin pasos de menos
    await u.click(screen.getByRole("button", { name: "Sumar Saice" }));
    expect(screen.getByText("1 unidad en el pedido")).toBeTruthy();
    await u.click(screen.getByRole("button", { name: "Revisar y enviar" }));
    expect(await screen.findByText("Total del pedido")).toBeTruthy();
    await u.click(screen.getByRole("button", { name: "Enviar a cocina" }));
    expect(await screen.findByText("Lo que recibe la cocina")).toBeTruthy();

    await u.click(screen.getByRole("button", { name: "Volver al mapa de mesas" }));
    expect(await screen.findByText("4 abiertas")).toBeTruthy();
  });
});
