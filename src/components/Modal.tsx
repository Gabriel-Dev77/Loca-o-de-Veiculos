import type { ReactNode } from "react";
import { Button } from "./Button";

interface ModalProps {
  show: boolean;
  title: string;
  children: ReactNode;
  onClose: () => void;
  onConfirm: () => void;
  confirmLabel?: string;
}

/** Modal de confirmação (usado principalmente para confirmar exclusões). */
export function Modal({ show, title, children, onClose, onConfirm, confirmLabel = "Confirmar" }: ModalProps) {
  if (!show) return null;

  return (
    <>
      <div className="modal d-block" tabIndex={-1} role="dialog">
        <div className="modal-dialog modal-dialog-centered">
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title">{title}</h5>
              <button type="button" className="btn-close" aria-label="Fechar" onClick={onClose} />
            </div>
            <div className="modal-body">{children}</div>
            <div className="modal-footer">
              <Button label="Cancelar" variant="secondary" onClick={onClose} />
              <Button label={confirmLabel} variant="danger" onClick={onConfirm} />
            </div>
          </div>
        </div>
      </div>
      <div className="modal-backdrop show" />
    </>
  );
}
