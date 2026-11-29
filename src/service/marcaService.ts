import type { Marca } from "../models/Marca";
import { criarCrudService, existeRegistro } from "./crudService";

export const marcaService = {
  ...criarCrudService<Marca>("/marcas"),

  /** RN06: marca com modelos vinculados não pode ser excluída. */
  possuiDependentes: (id: string): Promise<boolean> =>
    existeRegistro("/modelos", { marcaId: id }),
};
