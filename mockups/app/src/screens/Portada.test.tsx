// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { Portada } from "./Portada";

afterEach(cleanup);
beforeEach(() => sessionStorage.clear());

function montar() {
  return render(
    <MemoryRouter initialEntries={["/"]}>
      <Routes>
        <Route path="/" element={<Portada />} />
        <Route path="/cocina" element={<p>pantalla cocina</p>} />
        <Route path="/caja" element={<p>pantalla caja</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("la portada", () => {
  it("ofrece los dos modos y muestra el nombre del restaurante", () => {
    montar();
    expect(screen.getByText("La Casa del")).toBeTruthy();
    expect(screen.getByText("Chaqueño")).toBeTruthy();
    expect(screen.getByText("Cocina")).toBeTruthy();
    expect(screen.getByText("Caja")).toBeTruthy();
  });

  it("cocina entra sin PIN", async () => {
    const u = userEvent.setup();
    montar();
    await u.click(screen.getByText("Cocina"));
    expect(await screen.findByText("pantalla cocina")).toBeTruthy();
    expect(sessionStorage.getItem("casa-chaqueno/modo")).toBe("cocina");
  });

  it("caja no abre con el PIN corto", async () => {
    const u = userEvent.setup();
    montar();
    await u.click(screen.getByText("Caja"));
    await u.click(screen.getByRole("button", { name: "1" }));
    await u.click(screen.getByRole("button", { name: "Entrar con el PIN" }));
    expect(screen.getByText("Faltan dígitos: el PIN tiene 4.")).toBeTruthy();
    expect(screen.queryByText("pantalla caja")).toBeNull();
    expect(sessionStorage.getItem("casa-chaqueno/modo")).toBeNull();
  });

  it("caja abre al cuarto dígito", async () => {
    const u = userEvent.setup();
    montar();
    await u.click(screen.getByText("Caja"));
    for (const d of ["1", "2", "3", "4"]) {
      await u.click(screen.getByRole("button", { name: d }));
    }
    expect(await screen.findByText("pantalla caja")).toBeTruthy();
    expect(sessionStorage.getItem("casa-chaqueno/modo")).toBe("caja");
  });

  it("volver devuelve a la elección de modo", async () => {
    const u = userEvent.setup();
    montar();
    await u.click(screen.getByText("Caja"));
    await u.click(screen.getByRole("button", { name: /Volver/ }));
    expect(screen.getByText("¿Cómo entrás?")).toBeTruthy();
  });
});
