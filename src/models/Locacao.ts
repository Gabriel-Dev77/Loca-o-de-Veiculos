export type StatusLocacao = "ABERTA" | "FINALIZADA" | "CANCELADA";

export const statusLocacaoLabel: Record<StatusLocacao, string> = {
  ABERTA: "Aberta",
  FINALIZADA: "Finalizada",
  CANCELADA: "Cancelada",
};

/** Cor do badge do Bootstrap para cada status. */
export const corStatusLocacao: Record<StatusLocacao, string> = {
  ABERTA: "primary",
  FINALIZADA: "success",
  CANCELADA: "secondary",
};

export interface Locacao {
  id?: string;
  dataRetirada: string; // formato YYYY-MM-DDTHH:mm
  dataDevolucaoPrevista: string;
  dataDevolucaoReal?: string;
  kmRetirada: number;
  kmDevolucao?: number;
  valorTotal: number;
  status: StatusLocacao;
  clienteId: string;
  veiculoId: string;
}

export const locacaoInicial: Locacao = {
  dataRetirada: "",
  dataDevolucaoPrevista: "",
  kmRetirada: 0,
  valorTotal: 0,
  status: "ABERTA",
  clienteId: "",
  veiculoId: "",
};

const UM_DIA_EM_MS = 24 * 60 * 60 * 1000;

/** Quantidade de diárias entre duas datas. Fração de dia conta como diária inteira (mínimo 1). */
export function calcularDiarias(inicio: string, fim: string): number {
  const diferenca = new Date(fim).getTime() - new Date(inicio).getTime();
  if (Number.isNaN(diferenca) || diferenca <= 0) return 0;
  return Math.max(1, Math.ceil(diferenca / UM_DIA_EM_MS));
}

/** RF08: nº de diárias × valor da diária da categoria. */
export function calcularValorLocacao(diarias: number, valorDiaria: number): number {
  return diarias * valorDiaria;
}