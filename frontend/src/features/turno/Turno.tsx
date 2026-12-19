import { lazy } from "react";
const LinhaTemporal = lazy(() => import("./LinhaTemporal"));
const Notas = lazy(() => import("./Notas"));
const ModoTurno = lazy(() => import("./ModoTurno"));
// Ordem igual a TURNO_SUBTABS (nav.ts).
export default function TurnoSec({ sub }: { sub: number }) {
  return <div className="ev">{sub === 0 && <LinhaTemporal />}{sub === 1 && <Notas />}{sub === 2 && <ModoTurno />}</div>;
}
