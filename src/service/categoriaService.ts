import type { Categoria } from "../models/Categoria";
import { criarCrudService, existeRegistro } from "./crudService";

export const categoriaService = {
  ...criarCrudService<Categoria>("/categorias"),

  /** RN06: categoria com modelos vinculados não pode ser excluída. */
  possuiDependentes: (id: string): Promise<boolean> =>
    existeRegistro("/modelos", { categoriaId: id }),
};
