// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { DiaProvider } from "../domain/store";
import { Comanda } from "./Comanda";

afterEach(cleanup);
beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});

function montar(id = "m4") {
  return render(
    <DiaProvider>
      <MemoryRouter initialEntries={[`/mesas/${id}`]}>
        <Routes>
          <Route path="/mesas" element={<p>el mapa</p>} />
          <Route path="/mesas/:id" element={<Comanda />} />
        </Routes>
      </MemoryRouter>
    </DiaProvider>,
  );
}

type U = ReturnType<typeof userEvent.setup>;

const pieTotal = () => document.querySelector(".cartbar b")!.textContent;
const revisionTotal = () => document.querySelector(".foot b")!.textContent;

const revisar = (u: U) => u.click(screen.getByRole("button", { name: "Revisar y enviar" }));

async function pedirSaiceConNota(u: U, chips: string[]) {
  await u.click(screen.getByRole("button", { name: "Sumar Saice" }));
  await revisar(u);
  await u.click(screen.getByRole("button", { name: /Agregar nota/ }));
  for (const chip of chips) await u.click(screen.getByRole("button", { name: chip }));
  await u.click(screen.getByRole("button", { name: "Listo" }));
}

describe("elegir", () => {
  it("abre en el paso de elegir, con el pie sin platos y Revisar y enviar apagado", () => {
    montar();
    expect(screen.getByText("Mesa 4")).toBeTruthy();
    expect(screen.getByText("Ana · 2 platos")).toBeTruthy();
    expect(screen.getByText("Sin platos todavía")).toBeTruthy();
    expect(pieTotal()).toBe("Bs 0");
    expect((screen.getByRole("button", { name: "Revisar y enviar" }) as HTMLButtonElement).disabled).toBe(
      true,
    );
  });

  it("el + suma y el pie pasa a decir cuántas unidades y cuánto", async () => {
    const u = userEvent.setup();
    montar();

    await u.click(screen.getByRole("button", { name: "Sumar Saice" }));
    expect(screen.getByText("1 unidad en el pedido")).toBeTruthy();
    expect(pieTotal()).toBe("Bs 30");

    await u.click(screen.getByRole("button", { name: "Sumar Saice" }));
    expect(screen.getByText("2 unidades en el pedido")).toBeTruthy();
    expect(pieTotal()).toBe("Bs 60");
    expect((screen.getByRole("button", { name: "Revisar y enviar" }) as HTMLButtonElement).disabled).toBe(
      false,
    );
  });

  it("el sello dice lo que queda y el agotado no se puede pedir", async () => {
    const u = userEvent.setup();
    montar();

    const chancho = screen.getByRole("button", { name: "Sumar Chancho a la cruz" });
    expect(chancho.textContent).toMatch(/quedan\s*4/i);

    await u.click(screen.getByRole("tab", { name: "Sopas" }));
    const picante = screen.getByText("Picante mixto").closest(".fila") as HTMLElement;
    expect(within(picante).getByText(/agotado/i)).toBeTruthy();
    expect(within(picante).queryByRole("button")).toBeNull();

    await u.click(picante);
    expect(screen.getByText("Sin platos todavía")).toBeTruthy();
  });

  it("el sello QUEDAN aparece solo en los platos que el día cuenta", async () => {
    const u = userEvent.setup();
    montar();

    // Típicos: saice y chancho se cuentan; chicharrón y milanesa van sin límite
    const sellos = [
      screen.getByRole("button", { name: "Sumar Chancho a la cruz" }).textContent,
      screen.getByRole("button", { name: "Sumar Saice" }).textContent,
    ];
    expect(sellos[0]).toMatch(/quedan\s*4/i);
    expect(sellos[1]).toMatch(/quedan\s*3/i);
    expect(
      screen.getByRole("button", { name: "Sumar Chicharrón de chancho" }).textContent,
    ).not.toMatch(/quedan/i);
    expect(
      screen.getByRole("button", { name: "Sumar Milanesa con papas" }).textContent,
    ).not.toMatch(/quedan/i);

    // Sopas: la sopa se cuenta y el picante ya no tiene porciones
    await u.click(screen.getByRole("tab", { name: "Sopas" }));
    expect(screen.getByRole("button", { name: "Sumar Sopa de maní" }).textContent).toMatch(/quedan\s*4/i);
    const picante = screen.getByText("Picante mixto").closest(".fila") as HTMLElement;
    expect(within(picante).getByText(/agotado/i)).toBeTruthy();
  });

  it("lo que ya salió a cocina no se edita: el + de ese plato abre una línea nueva", async () => {
    const u = userEvent.setup();
    montar();

    await u.click(screen.getByRole("button", { name: "Sumar Chancho a la cruz" }));
    expect(screen.getByText("1 unidad en el pedido")).toBeTruthy();
    expect(pieTotal()).toBe("Bs 45");

    await revisar(u);
    expect(screen.getByText("1 unidad · 1 plato")).toBeTruthy();
  });

  it("un plato que ya está en cocina se puede volver a pedir hasta el tope del sello", async () => {
    const u = userEvent.setup();
    // la mesa 3 ya tiene 3 saice en cocina y el sello dice que quedan 3
    montar("m3");

    await u.click(screen.getByRole("button", { name: "Sumar Saice" }));
    expect(screen.getByText("1 unidad en el pedido")).toBeTruthy();
    expect(pieTotal()).toBe("Bs 30");
  });
});

describe("revisar", () => {
  it("Revisar y enviar muestra el pedido agrupado y su total", async () => {
    const u = userEvent.setup();
    montar();

    await u.click(screen.getByRole("button", { name: "Sumar Saice" }));
    await u.click(screen.getByRole("button", { name: "Sumar Saice" }));
    await revisar(u);

    expect(screen.getByText("Total del pedido")).toBeTruthy();
    expect(revisionTotal()).toBe("Bs 60");
    expect(screen.getByText("2 unidades · 1 plato")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Enviar a cocina" })).toBeTruthy();
  });

  it("la línea se despliega con los seis chips y la vista previa de lo que lee la cocina", async () => {
    const u = userEvent.setup();
    montar();

    await u.click(screen.getByRole("button", { name: "Sumar Saice" }));
    await revisar(u);
    await u.click(screen.getByRole("button", { name: /Agregar nota/ }));

    expect(screen.getByText("Notas para la cocina")).toBeTruthy();
    for (const chip of ["Sin ají", "Sin maní", "Bien cocido", "Sin cebolla", "Sin sal", "Para llevar"]) {
      expect(screen.getByRole("button", { name: chip })).toBeTruthy();
    }
    expect(screen.queryByText("Cocina va a leer")).toBeNull();

    await u.click(screen.getByRole("button", { name: "Sin maní" }));
    expect(screen.getByText("Cocina va a leer")).toBeTruthy();
    expect(screen.getByText(/1 × Saice ↳ Sin maní/)).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Sin maní" }).getAttribute("aria-pressed"),
    ).toBe("true");
  });

  it("dos chips dejan la nota en el orden del catálogo y Listo conserva la cantidad", async () => {
    const u = userEvent.setup();
    montar();

    await u.click(screen.getByRole("button", { name: "Sumar Saice" }));
    await revisar(u);
    await u.click(screen.getByRole("button", { name: /Agregar nota/ }));

    // se marcan al revés a propósito: la nota se guarda en el orden del catálogo
    await u.click(screen.getByRole("button", { name: "Bien cocido" }));
    await u.click(screen.getByRole("button", { name: "Sin maní" }));
    expect(screen.getByText(/↳ Sin maní · Bien cocido/)).toBeTruthy();

    await u.click(screen.getByRole("button", { name: "Listo" }));
    expect(screen.queryByText("Notas para la cocina")).toBeNull();
    expect(screen.getByRole("button", { name: /Notas/ }).textContent).toContain("· 2");

    // la cantidad y las notas son la misma línea: el + no abre otra
    await u.click(screen.getByRole("button", { name: "Sumar Saice" }));
    expect(revisionTotal()).toBe("Bs 60");
    await u.click(screen.getByRole("button", { name: /Notas/ }));
    expect(screen.getByText(/2 × Saice ↳ Sin maní · Bien cocido/)).toBeTruthy();
  });
});

describe("enviado", () => {
  it("Enviar a cocina deja el ticket de lo que recibe la cocina", async () => {
    const u = userEvent.setup();
    montar();

    await pedirSaiceConNota(u, ["Para llevar"]);
    await u.click(screen.getByRole("button", { name: "Enviar a cocina" }));

    expect(screen.getByRole("heading", { name: "Comanda enviada" })).toBeTruthy();
    expect(screen.getByText("Lo que recibe la cocina")).toBeTruthy();
    expect(screen.getByText(/1 × Saice/)).toBeTruthy();
    expect(screen.getByText("Para llevar")).toBeTruthy();
    // la mesa en el encabezado y la mesa en el ticket
    expect(screen.getAllByText("Mesa 4")).toHaveLength(2);
  });

  it("el ticket ofrece volver al mapa de mesas", async () => {
    const u = userEvent.setup();
    montar();

    await pedirSaiceConNota(u, ["Sin sal"]);
    await u.click(screen.getByRole("button", { name: "Enviar a cocina" }));
    await u.click(screen.getByRole("button", { name: "Volver al mapa de mesas" }));

    expect(await screen.findByText("el mapa")).toBeTruthy();
  });

  it("el ticket ofrece seguir sumando platos", async () => {
    const u = userEvent.setup();
    montar();

    await pedirSaiceConNota(u, ["Sin sal"]);
    await u.click(screen.getByRole("button", { name: "Enviar a cocina" }));
    await u.click(screen.getByRole("button", { name: "Seguir sumando platos" }));

    expect(screen.getByText("Sin platos todavía")).toBeTruthy();
    expect(pieTotal()).toBe("Bs 0");
    expect((screen.getByRole("button", { name: "Revisar y enviar" }) as HTMLButtonElement).disabled).toBe(
      true,
    );
  });
});

describe("las salidas", () => {
  it("cerrar una cuenta vacía la descarta en vez de dejarla en el mapa", async () => {
    const u = userEvent.setup();
    montar("mesa-vacia");
    expect(screen.getByText("Esa cuenta no existe")).toBeTruthy();
    await u.click(screen.getByRole("button", { name: "Volver al mapa" }));
    expect(await screen.findByText("el mapa")).toBeTruthy();
  });

  it("el ✕ del encabezado vuelve al mapa de mesas", async () => {
    const u = userEvent.setup();
    montar();
    await u.click(screen.getByRole("button", { name: "Cerrar y volver al mapa" }));
    expect(await screen.findByText("el mapa")).toBeTruthy();
  });
});
