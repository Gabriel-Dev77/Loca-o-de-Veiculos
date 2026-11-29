import type { ReactNode } from "react";

interface CardProps {
  title: string;
  children: ReactNode;
  actions?: ReactNode; // botões opcionais no cabeçalho
}

export function Card({ title, children, actions }: CardProps) {
  return (
    <div className="card shadow-sm mb-4">
      <div className="card-header d-flex justify-content-between align-items-center flex-wrap gap-2">
        <h5 className="mb-0">{title}</h5>
        {actions && <div className="d-flex gap-2 flex-wrap">{actions}</div>}
      </div>
      <div className="card-body">{children}</div>
    </div>
  );
}
