import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Stage } from "./components/Stage";
import { DiaProvider } from "./domain/store";
import { Portada } from "./screens/Portada";
import { Mapa } from "./screens/Mapa";
import { Comanda } from "./screens/Comanda";
import { Cocina } from "./screens/Cocina";
import { Cobro } from "./screens/Cobro";
import { Cierre } from "./screens/Cierre";
import { Preparacion } from "./screens/Preparacion";
import { SalirDemo } from "./components/SalirDemo";
import { RequiereCaja } from "./components/RequiereCaja";
import { basenameDeBase } from "./router-base";

export function App() {
  return (
    <DiaProvider>
      <BrowserRouter basename={basenameDeBase(import.meta.env.BASE_URL)}>
        <Routes>
          <Route
            path="/"
            element={
              <Stage width={1440} height={900}>
                <Portada />
              </Stage>
            }
          />
        <Route
          path="/mesas"
          element={
            <Stage width={460} height={940}>
              <Mapa />
            </Stage>
          }
        />
        <Route
          path="/mesas/:id"
          element={
            <Stage width={460} height={940}>
              <Comanda />
            </Stage>
          }
        />
        <Route
          path="/cocina"
          element={
            <Stage width={1280} height={800}>
              <Cocina />
            </Stage>
          }
        />
        <Route
          path="/caja"
          element={
            <Stage width={1280} height={800}>
              <RequiereCaja>
                <Cobro />
              </RequiereCaja>
            </Stage>
          }
        />
        <Route
          path="/caja/cierre"
          element={
            <Stage width={1280} height={800}>
              <RequiereCaja>
                <Cierre />
              </RequiereCaja>
            </Stage>
          }
        />
        <Route
          path="/preparacion"
          element={
            <Stage width={1280} height={800}>
              <Preparacion />
            </Stage>
          }
        />
      </Routes>
      <SalirDemo />
    </BrowserRouter>
    </DiaProvider>
  );
}
