export interface NotaFiscal {
  id?: string;
  numero: string;
  serie: string;
  dataEmissao: string; // formato YYYY-MM-DD
  valor: number;
  locacaoId: string;
}

export const notaFiscalInicial: NotaFiscal = {
  numero: "",
  serie: "1",
  dataEmissao: "",
  valor: 0,
  locacaoId: "",
};

/** Número único da nota fiscal, baseado na data/hora atual. */
export function gerarNumeroNotaFiscal(): string {
  return `NF-${Date.now()}`;
}