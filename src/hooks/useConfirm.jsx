import { useState } from 'react';

function ConfirmDialog({ message, title, confirmLabel, destructive, onConfirm, onCancel }) {
  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div className="confirm-dialog" onClick={(e) => e.stopPropagation()}>
        {title && <h3>{title}</h3>}
        <p>{message}</p>
        <div className="confirm-actions">
          <button className="confirm-btn-cancel" onClick={onCancel}>Cancelar</button>
          <button
            className={destructive ? 'confirm-btn-danger' : 'confirm-btn-ok'}
            onClick={onConfirm}
          >
            {confirmLabel ?? 'Confirmar'}
          </button>
        </div>
      </div>
    </div>
  );
}

export function useConfirm() {
  const [state, setState] = useState(null);

  function confirm(message, options = {}) {
    return new Promise((resolve) => setState({ message, options, resolve }));
  }

  function accept() { state.resolve(true);  setState(null); }
  function cancel() { state.resolve(false); setState(null); }

  const dialog = state ? (
    <ConfirmDialog
      message={state.message}
      title={state.options.title}
      confirmLabel={state.options.confirmLabel}
      destructive={state.options.destructive}
      onConfirm={accept}
      onCancel={cancel}
    />
  ) : null;

  return { confirm, dialog };
}
