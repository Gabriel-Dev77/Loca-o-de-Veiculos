export interface Manutencao {
  id?: string;
  data: string; // formato YYYY-MM-DD
  descricao: string;
  valor: number;
  veiculoId: string;
}

export const manutencaoInicial: Manutencao = {
  data: "",
  descricao: "",
  valor: 0,
  veiculoId: "",
};