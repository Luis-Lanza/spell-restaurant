import { describe, expect, it } from "vitest";
import { basenameDeBase } from "./router-base";

/**
 * El contrato: la base de Vite entra, el `basename` del router sale.
 *
 * GitHub Pages sirve la demo bajo `/spell-restaurant/`, y react-router compara
 * las rutas contra un pathname sin barra final, así que la base no se le puede
 * pasar tal cual.
 */
describe("la base de Vite como basename del router", () => {
  it("pierde la barra final cuando Pages sirve bajo subruta", () => {
    expect(basenameDeBase("/spell-restaurant/")).toBe("/spell-restaurant");
  });

  it("la raíz del dominio se queda en la raíz", () => {
    expect(basenameDeBase("/")).toBe("/");
  });

  it("una base vacía también es la raíz", () => {
    expect(basenameDeBase("")).toBe("/");
  });

  it("una base que ya viene sin barra final no cambia", () => {
    expect(basenameDeBase("/spell-restaurant")).toBe("/spell-restaurant");
  });
});
