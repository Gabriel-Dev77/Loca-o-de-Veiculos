export interface Contrato {
  id?: string;
  numero: string;
  dataEmissao: string; // formato YYYY-MM-DD
  termos: string;
  locacaoId: string;
}

export const termosPadrao =
  "O locatário declara receber o veículo nas condições descritas na vistoria de retirada " +
  "e se compromete a devolvê-lo na data prevista, respondendo por danos, multas e combustível.";

export const contratoInicial: Contrato = {
  numero: "",
  dataEmissao: "",
  termos: termosPadrao,
  locacaoId: "",
};

/** RF09: número único do contrato, baseado na data/hora atual. */
export function gerarNumeroContrato(): string {
  return `CTR-${Date.now()}`;
}