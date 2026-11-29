export type FormaPagamento = "PIX" | "CARTAO_CREDITO" | "CARTAO_DEBITO" | "DINHEIRO";

export type StatusPagamento = "PENDENTE" | "PAGO" | "CANCELADO";

export const formaPagamentoLabel: Record<FormaPagamento, string> = {
  PIX: "Pix",
  CARTAO_CREDITO: "Cartão de crédito",
  CARTAO_DEBITO: "Cartão de débito",
  DINHEIRO: "Dinheiro",
};

export const statusPagamentoLabel: Record<StatusPagamento, string> = {
  PENDENTE: "Pendente",
  PAGO: "Pago",
  CANCELADO: "Cancelado",
};

export interface Pagamento {
  id?: string;
  data: string; // formato YYYY-MM-DDTHH:mm
  valor: number;
  forma: FormaPagamento;
  status: StatusPagamento;
  locacaoId: string;
}

export const pagamentoInicial: Pagamento = {
  data: "",
  valor: 0,
  forma: "PIX",
  status: "PAGO",
  locacaoId: "",
};

/** Soma apenas os pagamentos com status PAGO. */
export function calcularTotalPago(pagamentos: Pagamento[]): number {
  return pagamentos
    .filter((p) => p.status === "PAGO")
    .reduce((total, p) => total + p.valor, 0);
}