export type TipoVistoria = "RETIRADA" | "DEVOLUCAO";

export type NivelCombustivel = "VAZIO" | "1/4" | "1/2" | "3/4" | "CHEIO";

export const tipoVistoriaLabel: Record<TipoVistoria, string> = {
  RETIRADA: "Retirada",
  DEVOLUCAO: "Devolução",
};

export const nivelCombustivelLabel: Record<NivelCombustivel, string> = {
  VAZIO: "Vazio",
  "1/4": "1/4",
  "1/2": "1/2",
  "3/4": "3/4",
  CHEIO: "Cheio",
};

export interface Vistoria {
  id?: string;
  tipo: TipoVistoria;
  data: string; // formato YYYY-MM-DDTHH:mm
  km: number;
  nivelCombustivel: NivelCombustivel;
  observacoes: string;
  locacaoId: string;
}

export const vistoriaInicial: Vistoria = {
  tipo: "RETIRADA",
  data: "",
  km: 0,
  nivelCombustivel: "CHEIO",
  observacoes: "",
  locacaoId: "",
};