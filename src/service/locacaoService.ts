import type { Locacao } from "../models/Locacao";
import { categoriaService } from "./categoriaService";
import { criarCrudService, existeRegistro } from "./crudService";
import { modeloService } from "./modeloService";
import { veiculoService } from "./veiculoService";

export const locacaoService = {
  ...criarCrudService<Locacao>("/locacoes"),

  /** RN01: verifica se o veículo já tem uma locação em aberto. */
  possuiLocacaoAberta: (veiculoId: string): Promise<boolean> =>
    existeRegistro("/locacoes", { veiculoId, status: "ABERTA" }),

  /** Busca o valor da diária do veículo: veículo -> modelo -> categoria. */
  buscarValorDiaria: async (veiculoId: string): Promise<number> => {
    const veiculo = await veiculoService.buscarPorId(veiculoId);
    const modelo = await modeloService.buscarPorId(veiculo.modeloId);
    const categoria = await categoriaService.buscarPorId(modelo.categoriaId);
    return categoria.valorLocacao;
  },
};
