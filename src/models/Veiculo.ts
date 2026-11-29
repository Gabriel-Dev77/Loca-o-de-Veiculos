import type { Locacao } from "./Locacao";
import type { Manutencao } from "./Manutencao";

export interface Veiculo {
  id?: string;
  chassi: string;
  placa: string;
  anoFabricacao: number;
  cor: string;
  kmRodado: number;
  modeloId: string;
}

export const veiculoInicial: Veiculo = {
  chassi: "",
  placa: "",
  anoFabricacao: new Date().getFullYear(),
  cor: "",
  kmRodado: 0,
  modeloId: "",
};

export type SituacaoVeiculo = "DISPONIVEL" | "LOCADO" | "MANUTENCAO";

export const situacaoVeiculoLabel: Record<SituacaoVeiculo, string> = {
  DISPONIVEL: "Disponível",
  LOCADO: "Locado",
  MANUTENCAO: "Em manutenção",
};

/**
 * RF16: define a situação do veículo.
 * - LOCADO: existe uma locação ABERTA para o veículo;
 * - MANUTENCAO: existe uma manutenção registrada para a data de hoje;
 * - DISPONIVEL: nos demais casos.
 */
export function calcularSituacaoVeiculo(
  veiculoId: string,
  locacoes: Locacao[],
  manutencoes: Manutencao[],
  hoje: string,
): SituacaoVeiculo {
  const locado = locacoes.some((l) => l.veiculoId === veiculoId && l.status === "ABERTA");
  if (locado) return "LOCADO";

  const emManutencao = manutencoes.some((m) => m.veiculoId === veiculoId && m.data === hoje);
  if (emManutencao) return "MANUTENCAO";

  return "DISPONIVEL";
}