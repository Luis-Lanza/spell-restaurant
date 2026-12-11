// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { DiaProvider } from "../domain/store";
import { Cobro } from "./Cobro";

afterEach(cleanup);
beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});

function montar() {
  return render(
    <DiaProvider>
      <MemoryRouter initialEntries={["/caja"]}>
        <Cobro />
      </MemoryRouter>
    </DiaProvider>,
  );
}

const cuentas = () => Array.from(document.querySelectorAll<HTMLButtonElement>(".cuenta"));

describe("el cobro", () => {
  it("abre con la cuenta que pidió la cuenta y su total", () => {
    montar();
    expect(cuentas()).toHaveLength(5);
    expect(cuentas()[0].getAttribute("aria-current")).toBe("true");
    expect(cuentas()[0].textContent).toContain("Mesa 6");
  });

  it("el cobro en efectivo no se habilita hasta cubrir el total", async () => {
    const u = userEvent.setup();
    montar();
    const boton = screen.getByRole("button", { name: "Cobrar y liberar mesa" }) as HTMLButtonElement;
    expect(boton.disabled).toBe(true);

    await u.type(screen.getByLabelText("Paga con"), "100");
    expect(boton.disabled).toBe(true);

    await u.click(screen.getByRole("button", { name: "Justo" }));
    expect(boton.disabled).toBe(false);
  });

  it("cobrar libera la mesa y la saca de la lista", async () => {
    const u = userEvent.setup();
    montar();
    await u.click(screen.getByRole("button", { name: "Justo" }));
    await u.click(screen.getByRole("button", { name: "Cobrar y liberar mesa" }));

    expect(cuentas()).toHaveLength(4);
    expect(cuentas().some((c) => c.textContent?.includes("Mesa 6"))).toBe(false);
    expect(screen.getByText(/Mesa 6 cobrada/)).toBeTruthy();
  });

  it("el pago por QR exige la confirmación humana", async () => {
    const u = userEvent.setup();
    montar();
    await u.click(screen.getByRole("tab", { name: "QR" }));
    const boton = screen.getByRole("button", { name: "Cobrar y liberar mesa" }) as HTMLButtonElement;
    expect(boton.disabled).toBe(true);

    await u.click(screen.getByText(/El pago ya llegó a mi cuenta/));
    expect(boton.disabled).toBe(false);
  });

  it("el mixto no deja cobrar si no suma exacto", async () => {
    const u = userEvent.setup();
    montar();
    await u.click(screen.getByRole("tab", { name: "Mixto" }));
    const boton = screen.getByRole("button", { name: "Cobrar y liberar mesa" }) as HTMLButtonElement;

    await u.type(screen.getByLabelText("En efectivo"), "100");
    await u.type(screen.getByLabelText("Por QR"), "100");
    expect(boton.disabled).toBe(true);
    expect(screen.getByText("Faltan")).toBeTruthy();

    await u.clear(screen.getByLabelText("En efectivo"));
    await u.clear(screen.getByLabelText("Por QR"));
    const total = Number(cuentas()[0].querySelector(".monto")!.textContent!.replace(/\D/g, ""));
    await u.type(screen.getByLabelText("En efectivo"), String(total));
    expect(boton.disabled).toBe(false);
  });

  it("elegir otra cuenta resetea el cobro", async () => {
    const u = userEvent.setup();
    montar();
    await u.click(screen.getByRole("button", { name: "Justo" }));
    expect((screen.getByLabelText("Paga con") as HTMLInputElement).value).not.toBe("");

    await u.click(cuentas()[1]);
    expect((screen.getByLabelText("Paga con") as HTMLInputElement).value).toBe("");
  });

  it("el fiado pide el nombre y saca la cuenta sin tocar la caja", async () => {
    const u = userEvent.setup();
    montar();
    await u.click(screen.getByRole("button", { name: "Cerró sin pago (fiado)" }));

    const boton = screen.getByRole("button", { name: "Cerrar como fiado" });
    await u.click(boton);
    expect(screen.getByText(/Ponele el nombre/)).toBeTruthy();

    await u.type(screen.getByLabelText("¿Quién debe?"), "Doña Rosa");
    await u.click(boton);
    expect(cuentas()).toHaveLength(4);
    expect(screen.getByText(/quedó fiada a nombre de Doña Rosa/)).toBeTruthy();
  });
});
