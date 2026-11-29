import type { Cliente } from "../models/Cliente";
import { criarCrudService, existeRegistro, valorEmUso } from "./crudService";

export const clienteService = {
  ...criarCrudService<Cliente>("/clientes"),

  /** RN06: cliente com locações não pode ser excluído. */
  possuiDependentes: (id: string): Promise<boolean> =>
    existeRegistro("/locacoes", { clienteId: id }),

  /** RF06: CPF não pode se repetir. */
  cpfEmUso: (cpf: string, idAtual?: string): Promise<boolean> =>
    valorEmUso("/clientes", "cpf", cpf, idAtual),

  /** RF06: CNH não pode se repetir. */
  cnhEmUso: (cnh: string, idAtual?: string): Promise<boolean> =>
    valorEmUso("/clientes", "cnh", cnh, idAtual),
};
