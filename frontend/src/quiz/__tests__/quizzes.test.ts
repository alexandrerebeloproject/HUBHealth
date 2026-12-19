// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { codigoResultado, descodificar, codificar, lerCodigos, vista } from "../gerar";
import { registarCodigos } from "../registo";
import { adotarOrfaos, editarPergunta, guardarQuiz, listarQuizzes, perguntasDoQuiz, removerPergunta, resultadosDoQuiz } from "../quizzes";

const cfg = { titulo: "Equipa B", ids: [1, 2, 3], seed: 42, mostrar: true };
describe("arquivo de quizzes", () => {
  beforeEach(() => localStorage.clear());
  it("guarda uma vez, regista envios e junta os resultados do mesmo quiz", () => {
    guardarQuiz(cfg, "Ligação copiada"); guardarQuiz(cfg, "Partilhado por WhatsApp");
    expect(listarQuizzes()).toHaveLength(1); expect(listarQuizzes()[0].historico.map((e) => e.tipo)).toEqual(["criado", "enviado", "enviado"]);
    const v = vista(cfg); registarCodigos(lerCodigos(codigoResultado(cfg, "Ana", v, [v[0].certa, v[1].certa, 9])));
    expect(resultadosDoQuiz(listarQuizzes()[0])).toHaveLength(1);
  });
  it("editar uma pergunta do banco cria versão do quiz que segue na ligação", () => {
    const q = guardarQuiz(cfg);
    editarPergunta(q.id, 2, { q: "Pergunta corrigida?", ok: "Sim", erradas: ["Não", "Talvez", "Nunca"], e: "Porque sim." });
    const n = listarQuizzes()[0]; const ps = perguntasDoQuiz(n);
    expect(ps[1].q).toBe("Pergunta corrigida?"); expect(n.cfg.ids[1]).toBeGreaterThan(10001);
    const lido = descodificar(codificar(n.cfg))!; const v = vista(lido); expect(v[1].opcoes[v[1].certa]).toBe("Sim");
    expect(n.historico[n.historico.length - 1].texto).toMatch(/enunciado, resposta certa/);
    removerPergunta(n.id, 1); expect(listarQuizzes()[0].cfg.ids).toHaveLength(2);
  });
  it("resultados de quizzes desconhecidos ganham cartão", () => {
    const v = vista(cfg); registarCodigos(lerCodigos(codigoResultado(cfg, "Rui", v, [])));
    expect(adotarOrfaos()).toBe(1); expect(adotarOrfaos()).toBe(0); expect(listarQuizzes()[0].cfg.titulo).toBe("Equipa B");
  });
});
