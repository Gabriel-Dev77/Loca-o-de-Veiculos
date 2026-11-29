import type { Modelo } from "../models/Modelo";
import { criarCrudService, existeRegistro } from "./crudService";

export const modeloService = {
  ...criarCrudService<Modelo>("/modelos"),

  /** RN06: modelo com veículos vinculados não pode ser excluído. */
  possuiDependentes: (id: string): Promise<boolean> =>
    existeRegistro("/veiculos", { modeloId: id }),
};
