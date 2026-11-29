import { api } from "./api";

/** Toda entidade salva no JSON Server tem um id opcional (gerado na criação). */
export interface Entidade {
  id?: string;
}

/** Filtros enviados como query string, ex.: { marcaId: "1" } vira ?marcaId=1 */
export type Filtros = Record<string, string>;

/**
 * Cria as 5 operações básicas (listar, buscarPorId, criar, atualizar, excluir)
 * para um recurso do JSON Server. Cada serviço de entidade usa esta função.
 */
export function criarCrudService<T extends Entidade>(recurso: string) {
  return {
    listar: async (filtros?: Filtros): Promise<T[]> =>
      (await api.get<T[]>(recurso, { params: filtros })).data,

    buscarPorId: async (id: string): Promise<T> =>
      (await api.get<T>(`${recurso}/${id}`)).data,

    criar: async (obj: T): Promise<T> =>
      (await api.post<T>(recurso, obj)).data,

    atualizar: async (id: string, obj: T): Promise<T> =>
      (await api.put<T>(`${recurso}/${id}`, obj)).data,

    excluir: async (id: string): Promise<void> => {
      await api.delete(`${recurso}/${id}`);
    },
  };
}

/** RN06: verifica se existe algum registro no recurso que satisfaça o filtro. */
export async function existeRegistro(recurso: string, filtros: Filtros): Promise<boolean> {
  const resposta = await api.get<Entidade[]>(recurso, { params: filtros });
  return resposta.data.length > 0;
}

/**
 * Verifica se um valor único (placa, chassi, cpf, cnh) já está em uso por OUTRO registro.
 * idAtual é o id do registro que está sendo editado (ou undefined num cadastro novo).
 */
export async function valorEmUso(
  recurso: string,
  campo: string,
  valor: string,
  idAtual?: string,
): Promise<boolean> {
  const resposta = await api.get<Entidade[]>(recurso, { params: { [campo]: valor } });
  return resposta.data.some((registro) => registro.id !== idAtual);
}
