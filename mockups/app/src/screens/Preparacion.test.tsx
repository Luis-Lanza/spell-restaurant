// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { DiaProvider } from "../domain/store";
import { Preparacion } from "./Preparacion";

afterEach(cleanup);
beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});

function montar() {
  return render(
    <DiaProvider>
      <MemoryRouter initialEntries={["/preparacion"]}>
        <Preparacion />
      </MemoryRouter>
    </DiaProvider>,
  );
}

const filaDe = (nombre: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(".fila")).find((f) => f.textContent?.includes(nombre))!;

describe("preparación del día", () => {
  it("abre en los platos del día con su carta y sus porciones", () => {
    montar();
    expect(screen.getByRole("tab", { name: /Platos del día/ })).toBeTruthy();
    expect(screen.getByText("Chancho a la cruz")).toBeTruthy();
    expect(screen.getByText("Bs 45")).toBeTruthy();
  });

  it("una tanda suma porciones al inicial", async () => {
    const u = userEvent.setup();
    montar();
    // la milanesa del día va sin límite: la tanda se prueba en un plato contado
    const fila = filaDe("Sopa de maní");
    expect(within(fila).getByText("30")).toBeTruthy();

    await u.click(within(fila).getByRole("button", { name: "+ Tanda" }));
    const cant = screen.getByLabelText("Porciones de Sopa de maní");
    await u.clear(cant);
    await u.type(cant, "5");
    await u.click(screen.getByRole("button", { name: "Agregar" }));

    expect(within(filaDe("Sopa de maní")).getByText("35")).toBeTruthy();
  });

  it("el aviso por revisar cuenta los platos del día y no los que van sin límite", () => {
    montar();
    // sopa, chancho, picante y saice: los cuatro que el día cuenta
    expect(screen.getByRole("tab", { name: /4 por revisar/ })).toBeTruthy();

    for (const nombre of ["Chicharrón de chancho", "Milanesa con papas"]) {
      const fila = filaDe(nombre);
      expect(within(fila).getByText("sin límite")).toBeTruthy();
      expect(within(fila).getByText("—")).toBeTruthy();
      // sin límite no tiene sello de estado ni cuenta como revisable
      expect(within(fila).queryByText("bajo")).toBeNull();
      expect(within(fila).queryByText("agotado")).toBeNull();
    }
  });

  it("una tanda en cero se rechaza con motivo", async () => {
    const u = userEvent.setup();
    montar();
    await u.click(within(filaDe("Saice")).getByRole("button", { name: "+ Tanda" }));
    const cant = screen.getByLabelText("Porciones de Saice");
    await u.clear(cant);
    await u.type(cant, "0");
    await u.click(screen.getByRole("button", { name: "Agregar" }));
    expect(screen.getByText("La tanda tiene que ser mayor que cero.")).toBeTruthy();
  });

  it("un plato nuevo entra a la carta", async () => {
    const u = userEvent.setup();
    montar();
    await u.click(screen.getByRole("button", { name: "+ Plato" }));
    await u.type(screen.getByLabelText("Nombre"), "Chorizo chaqueño");
    await u.type(screen.getByLabelText("Precio"), "28");
    await u.click(screen.getByRole("button", { name: "Guardar" }));
    expect(screen.getByText("Chorizo chaqueño")).toBeTruthy();
    expect(screen.getByText(/entró a la carta/)).toBeTruthy();
  });

  it("el plato nuevo queda sin límite, no agotado", async () => {
    const u = userEvent.setup();
    montar();
    await u.click(screen.getByRole("button", { name: "+ Plato" }));
    await u.type(screen.getByLabelText("Nombre"), "Empanada");
    await u.type(screen.getByLabelText("Precio"), "8");
    await u.click(screen.getByRole("button", { name: "Guardar" }));
    expect(within(filaDe("Empanada")).getByText("sin límite")).toBeTruthy();
  });

  it("un plato con ventas no muestra borrar, solo archivar", async () => {
    montar();
    fireEvent.click(within(filaDe("Chancho a la cruz")).getByRole("button", { name: "Editar" }));
    expect(screen.queryByRole("button", { name: "Borrar" })).toBeNull();
    expect(screen.getByRole("button", { name: "Ya no se hace" })).toBeTruthy();
  });

  it("archivar saca la tanda y deja el sello sin hacer", async () => {
    const u = userEvent.setup();
    montar();
    fireEvent.click(within(filaDe("Milanesa con papas")).getByRole("button", { name: "Editar" }));
    await u.click(screen.getByRole("button", { name: "Ya no se hace" }));
    const fila = filaDe("Milanesa con papas");
    expect(within(fila).getByText("sin hacer")).toBeTruthy();
    expect(within(fila).queryByRole("button", { name: "+ Tanda" })).toBeNull();
  });

  it("el combo de sección deja crear una nueva sin salir del formulario", async () => {
    const u = userEvent.setup();
    montar();
    await u.click(screen.getByRole("button", { name: "+ Plato" }));
    await u.click(document.querySelector(".combo-btn") as HTMLElement);
    await u.click(screen.getByRole("button", { name: "+ Sección" }));
    await u.type(screen.getByPlaceholderText("Nombre de la sección"), "Postres");
    await u.click(screen.getByRole("button", { name: "Agregar" }));
    expect(screen.getByRole("button", { name: /Postres/ })).toBeTruthy();
  });

  it("en insumos, marcar se cuenta al cierre cambia la casilla", async () => {
    const u = userEvent.setup();
    montar();
    await u.click(screen.getByRole("tab", { name: /Insumos/ }));
    const marca = screen.getByRole("button", { name: "Pan se cuenta al cierre" });
    expect(marca.getAttribute("aria-pressed")).toBe("false");
    await u.click(marca);
    expect(screen.getByRole("button", { name: "Pan se cuenta al cierre" }).getAttribute("aria-pressed")).toBe("true");
  });

  it("una compra suma stock al insumo", async () => {
    const u = userEvent.setup();
    montar();
    await u.click(screen.getByRole("tab", { name: /Insumos/ }));
    await u.click(within(filaDe("Aceite")).getByRole("button", { name: "+ Compra" }));
    const cant = screen.getByLabelText("Cantidad de Aceite");
    await u.clear(cant);
    await u.type(cant, "2");
    await u.click(screen.getByRole("button", { name: "Agregar" }));
    // queda 3 L + 2 = 5 L (el umbral dice 4 L, por eso se busca el 5)
    expect(within(filaDe("Aceite")).getByText("5 L")).toBeTruthy();
  });
});
