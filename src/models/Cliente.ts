export interface Cliente {
  id?: string;
  nome: string;
  cpf: string;
  cnh: string;
  validadeCnh: string; // formato YYYY-MM-DD
  telefone: string;
  email: string;
  endereco: string;
}

export const clienteInicial: Cliente = {
  nome: "",
  cpf: "",
  cnh: "",
  validadeCnh: "",
  telefone: "",
  email: "",
  endereco: "",
};

/** RN03: a CNH está vencida se a validade for anterior à data de referência. */
export function cnhVencida(cliente: Cliente, dataReferencia: string): boolean {
  return cliente.validadeCnh < dataReferencia.slice(0, 10);
}