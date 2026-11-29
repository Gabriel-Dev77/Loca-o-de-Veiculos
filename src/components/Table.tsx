import type { ReactNode } from "react";
import { Button } from "./Button";

export interface Coluna<T> {
  titulo: string;
  render: (item: T) => ReactNode;
}

interface TableProps<T> {
  columns: Coluna<T>[];
  data: T[];
  onEdit?: (item: T) => void;
  onDelete?: (item: T) => void;
  extraActions?: (item: T) => ReactNode; // botões extras por linha
  emptyMessage?: string;
}

/** Tabela genérica: funciona com qualquer entidade que tenha id. */
export function Table<T extends { id?: string }>({
  columns,
  data,
  onEdit,
  onDelete,
  extraActions,
  emptyMessage = "Nenhum registro encontrado.",
}: TableProps<T>) {
  const temAcoes = Boolean(onEdit || onDelete || extraActions);

  return (
    <div className="table-responsive">
      <table className="table table-striped table-hover align-middle">
        <thead className="table-dark">
          <tr>
            {columns.map((coluna) => (
              <th key={coluna.titulo}>{coluna.titulo}</th>
            ))}
            {temAcoes && <th className="text-end">Ações</th>}
          </tr>
        </thead>
        <tbody>
          {data.length === 0 && (
            <tr>
              <td colSpan={columns.length + (temAcoes ? 1 : 0)} className="text-center text-muted">
                {emptyMessage}
              </td>
            </tr>
          )}
          {data.map((item, indice) => (
            <tr key={item.id ?? indice}>
              {columns.map((coluna) => (
                <td key={coluna.titulo}>{coluna.render(item)}</td>
              ))}
              {temAcoes && (
                <td className="text-end">
                  <div className="d-inline-flex gap-1 flex-wrap justify-content-end">
                    {extraActions?.(item)}
                    {onEdit && (
                      <Button label="Editar" icon="pencil" size="sm" variant="warning" onClick={() => onEdit(item)} />
                    )}
                    {onDelete && (
                      <Button label="Excluir" icon="trash" size="sm" variant="danger" onClick={() => onDelete(item)} />
                    )}
                  </div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
