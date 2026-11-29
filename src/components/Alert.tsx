export type AlertType = "success" | "danger" | "warning" | "info";

/** Formato usado pelas páginas para guardar o alerta no estado. */
export interface AlertaInfo {
  type: AlertType;
  message: string;
}

interface AlertProps {
  type: AlertType;
  message: string;
  onClose?: () => void;
}

export function Alert({ type, message, onClose }: AlertProps) {
  return (
    <div className={`alert alert-${type} d-flex justify-content-between align-items-center`} role="alert">
      <span>{message}</span>
      {onClose && <button type="button" className="btn-close" aria-label="Fechar" onClick={onClose} />}
    </div>
  );
}
