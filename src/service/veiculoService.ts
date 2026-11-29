import type { Veiculo } from "../models/Veiculo";
import { criarCrudService, existeRegistro, valorEmUso } from "./crudService";

export const veiculoService = {
  ...criarCrudService<Veiculo>("/veiculos"),

  /** RN06: veículo com manutenções ou locações não pode ser excluído. */
  possuiDependentes: async (id: string): Promise<boolean> =>
    (await existeRegistro("/manutencoes", { veiculoId: id })) ||
    (await existeRegistro("/locacoes", { veiculoId: id })),

  /** RF04: placa não pode se repetir. */
  placaEmUso: (placa: string, idAtual?: string): Promise<boolean> =>
    valorEmUso("/veiculos", "placa", placa, idAtual),

  /** RF04: chassi não pode se repetir. */
  chassiEmUso: (chassi: string, idAtual?: string): Promise<boolean> =>
    valorEmUso("/veiculos", "chassi", chassi, idAtual),
};
