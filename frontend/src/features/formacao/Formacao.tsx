import { lazy } from "react";
const Flashcards = lazy(() => import("./Flashcards"));
const CasosInterativos = lazy(() => import("./CasosInterativos"));
const Competencias = lazy(() => import("./Competencias"));
const Pacotes = lazy(() => import("./Pacotes"));
// Ordem igual a FORMACAO_SUBTABS (nav.ts).
export default function Formacao({ sub }: { sub: number }) {
  return <>{sub === 0 && <Flashcards />}{sub === 1 && <CasosInterativos />}{sub === 2 && <Competencias />}{sub === 3 && <Pacotes />}</>;
}
