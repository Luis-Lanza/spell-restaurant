// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "../App";
import { fijarModo } from "../domain/sesion";

/**
 * S5: la caja pide PIN. Sin el modo "caja" que fija la portada, `/caja` y
 * `/caja/cierre` vuelven a la portada; la cocina no pide PIN.
 */
afterEach(cleanup);
beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  window.history.pushState({}, "", "/");
});

const irA = (ruta: string) => window.history.pushState({}, "", ruta);
const portada = () => screen.findByText("¿Cómo entrás?");
const cobro = () => screen.findByText("Cuentas abiertas");
const cierre = () => screen.findByText("Total vendido hoy");

describe("la guarda de la caja", () => {
  it("sin modo previo, /caja no muestra el cobro y vuelve a la portada", async () => {
    irA("/caja");
    render(<App />);

    expect(await portada()).toBeTruthy();
    expect(window.location.pathname).toBe("/");
    expect(screen.queryByText("Cuentas abiertas")).toBeNull();
    expect(screen.queryByRole("button", { name: "Cobrar y liberar mesa" })).toBeNull();
  });

  it("sin modo previo, /caja/cierre tampoco se abre", async () => {
    irA("/caja/cierre");
    render(<App />);

    expect(await portada()).toBeTruthy();
    expect(window.location.pathname).toBe("/");
    expect(screen.queryByText("Total vendido hoy")).toBeNull();
  });

  it("con el modo caja, /caja cobra y /caja/cierre cierra", async () => {
    fijarModo("caja");
    irA("/caja");
    const primera = render(<App />);

    expect(await cobro()).toBeTruthy();
    expect(window.location.pathname).toBe("/caja");

    primera.unmount();
    irA("/caja/cierre");
    render(<App />);

    expect(await cierre()).toBeTruthy();
    expect(window.location.pathname).toBe("/caja/cierre");
  });

  it("con el modo cocina, /caja vuelve a la portada", async () => {
    fijarModo("cocina");
    irA("/caja");
    render(<App />);

    expect(await portada()).toBeTruthy();
    expect(window.location.pathname).toBe("/");
  });

  it("la cocina no pide PIN: /cocina abre sin modo previo", async () => {
    irA("/cocina");
    render(<App />);

    expect(await screen.findByText("Pendiente")).toBeTruthy();
    expect(window.location.pathname).toBe("/cocina");
    expect(screen.queryByText("¿Cómo entrás?")).toBeNull();
  });

  it("el camino real no queda en bucle: tecla 2, PIN completo y la caja se queda", async () => {
    const u = userEvent.setup();
    render(<App />);
    expect(await portada()).toBeTruthy();

    await u.keyboard("2");
    expect(await screen.findByText("PIN de caja")).toBeTruthy();
    for (const d of ["1", "2", "3", "4"]) {
      await u.click(screen.getByRole("button", { name: d }));
    }

    expect(await cobro()).toBeTruthy();
    // ni un instante después la guarda se lleva la pantalla a la portada
    await new Promise((listo) => setTimeout(listo, 20));
    expect(window.location.pathname).toBe("/caja");
    expect(screen.getByText("Cuentas abiertas")).toBeTruthy();
    expect(screen.queryByText("¿Cómo entrás?")).toBeNull();
  });

  it("el cierre vuelve a la caja sin rebotar a la portada", async () => {
    const u = userEvent.setup();
    fijarModo("caja");
    irA("/caja/cierre");
    render(<App />);

    await u.click(await screen.findByRole("button", { name: /Volver a la caja/ }));
    expect(await cobro()).toBeTruthy();
    await waitFor(() => expect(window.location.pathname).toBe("/caja"));
  });
});
