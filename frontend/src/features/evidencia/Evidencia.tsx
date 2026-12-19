import { useState } from "react";
import { usePedido } from "../../lib/pedido";
import { irPara } from "../../layout/rota";
import Alertas from "./Alertas";
import CompararEstudos from "./CompararEstudos";
import Guidelines from "./Guidelines";
import LeituraCritica from "./LeituraCritica";
import Leitor from "./Leitor";
import Referencias from "./Referencias";
import Revisao from "./Revisao";

// Ordem igual a EVIDENCIA_SUBTABS (nav.ts).
export default function Evidencia({ sub }: { sub: number }) {
  const [refId, setRefId] = useState("");
  const abrirFicha = (id: string) => { setRefId(id); irPara({ section: "evidencia", sub: 1 }); };
  usePedido("ficha", abrirFicha);
  return (
    <div className="ev">
      {sub === 0 && <Referencias abrirFicha={abrirFicha} />}
      {sub === 1 && <LeituraCritica refId={refId} setRefId={setRefId} />}
      {sub === 2 && <CompararEstudos abrirFicha={abrirFicha} />}
      {sub === 3 && <Revisao />}
      {sub === 4 && <Alertas />}
      {sub === 5 && <Guidelines />}
      {sub === 6 && <Leitor />}
    </div>
  );
}
