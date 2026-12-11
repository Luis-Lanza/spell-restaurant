// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "../App";
import { fijarModo } from "../domain/sesion";

/**
 * El chrome de la demo: volver a la portada y dejar el día como nuevo.
 *
 * Vive fuera del artboard y no es parte del producto, pero quien presenta
 * tiene que poder deshacer una tarde desordenada en dos toques, sin caminar el
 * cierre ni pedirle ayuda a quien construyó la demo.
 */
afterEach(cleanup);
beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  fijarModo("caja");
  window.history.pushState({}, "", "/");
});

const irA = (ruta: string) => window.history.pushState({}, "", ruta);
const reiniciar = () => screen.getByRole("button", { name: /Reiniciar el día/ });
const confirmar = () => screen.getByRole("button", { name: "Sí, reiniciar" });
const cancelar = () => screen.getByRole("button", { name: "No" });
const aviso = () => screen.getByText(/Se pierde lo cargado hoy/).closest('[aria-live="polite"]');

/** Una venta de verdad, con el arnés del producto: la mesa 6 se cobra y se libera. */
async function cobrarMesa6(u: ReturnType<typeof userEvent.setup>) {
  await u.click(await screen.findByRole("button", { name: "Justo" }));
  await u.click(screen.getByRole("button", { name: "Cobrar y liberar mesa" }));
  expect(screen.getByText(/Mesa 6 cobrada/)).toBeTruthy();
  await waitFor(() => expect(screen.queryAllByText("Mesa 6")).toHaveLength(0));
}

describe("el chrome de la demo", () => {
  it("no se dibuja en la portada", () => {
    render(<App />);
    expect(screen.getByText("¿Cómo entrás?")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Portada/ })).toBeNull();
    expect(screen.queryByRole("button", { name: /Reiniciar/ })).toBeNull();
  });

  it("Portada devuelve a la portada", async () => {
    const u = userEvent.setup();
    irA("/preparacion");
    render(<App />);
    await u.click(await screen.findByRole("button", { name: /Portada/ }));
    expect(await screen.findByText("¿Cómo entrás?")).toBeTruthy();
    expect(window.location.pathname).toBe("/");
  });

  it("Escape sigue volviendo a la portada desde una pantalla", async () => {
    const u = userEvent.setup();
    irA("/cocina");
    render(<App />);
    await u.keyboard("{Escape}");
    expect(await screen.findByText("¿Cómo entrás?")).toBeTruthy();
  });

  it("un solo click en Reiniciar el día no reinicia: pide confirmación", async () => {
    const u = userEvent.setup();
    irA("/caja");
    render(<App />);
    await cobrarMesa6(u);

    await u.click(reiniciar());

    expect(aviso()).toBeTruthy();
    expect(confirmar()).toBeTruthy();
    expect(cancelar()).toBeTruthy();
    // el día desordenado sigue ahí: primer click no borra la tarde
    expect(screen.getByText("Cuentas abiertas")).toBeTruthy();
    expect(window.location.pathname).toBe("/caja");
    expect(screen.queryAllByText("Mesa 6")).toHaveLength(0);
  });

  it("al confirmar, el día vuelve al estado inicial y queda en la portada", async () => {
    const u = userEvent.setup();
    irA("/caja");
    const primera = render(<App />);
    await cobrarMesa6(u);

    await u.click(reiniciar());
    await u.click(confirmar());

    expect(await screen.findByText("¿Cómo entrás?")).toBeTruthy();
    expect(window.location.pathname).toBe("/");

    // las cinco cuentas del seed están abiertas otra vez, con la mesa 6 incluida
    primera.unmount();
    irA("/caja");
    render(<App />);
    await waitFor(() => expect(screen.queryAllByText("Mesa 6").length).toBeGreaterThan(0));

    // y el cierre vuelve a leer la venta del día inicial, sin la venta de la prueba
    cleanup();
    irA("/caja/cierre");
    render(<App />);
    expect(await screen.findByText("Total vendido hoy")).toBeTruthy();
    expect(document.querySelector(".fila.vendido .v")!.textContent).toBe("Bs 2.540");
  });

  it("No cancela sin tocar el día", async () => {
    const u = userEvent.setup();
    irA("/caja");
    const primera = render(<App />);
    await cobrarMesa6(u);

    await u.click(reiniciar());
    await u.click(cancelar());

    expect(screen.queryByRole("button", { name: "Sí, reiniciar" })).toBeNull();
    expect(reiniciar()).toBeTruthy();
    expect(screen.queryAllByText("Mesa 6")).toHaveLength(0);

    // después de recargar, la venta sigue cobrada: el "no" no guardó un día nuevo
    primera.unmount();
    irA("/caja");
    render(<App />);
    await waitFor(() => expect(screen.queryAllByText("Mesa 6")).toHaveLength(0));
  });

  it("Escape cancela la confirmación sin reiniciar ni salir de la pantalla", async () => {
    const u = userEvent.setup();
    irA("/caja");
    render(<App />);
    await cobrarMesa6(u);

    await u.click(reiniciar());
    expect(aviso()).toBeTruthy();
    await u.keyboard("{Escape}");

    expect(screen.queryByRole("button", { name: "Sí, reiniciar" })).toBeNull();
    expect(reiniciar()).toBeTruthy();
    // el Escape del chrome no se lleva la pantalla a la portada
    expect(screen.getByText("Cuentas abiertas")).toBeTruthy();
    expect(window.location.pathname).toBe("/caja");
    expect(screen.queryAllByText("Mesa 6")).toHaveLength(0);
  });
});
