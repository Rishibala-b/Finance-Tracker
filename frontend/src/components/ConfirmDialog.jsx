import { useEffect, useRef } from 'react';
import Button from './Button';

/** Modal confirmation built on the native <dialog> element (focus trap and Esc come for free). */
export default function ConfirmDialog({ open, title, message, confirmLabel = 'Confirm', loading, onConfirm, onCancel }) {
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog ref={ref} className="dialog" onCancel={(e) => { e.preventDefault(); if (!loading) onCancel(); }}>
      <h3>{title}</h3>
      <p>{message}</p>
      <div className="dialog-actions">
        <Button variant="ghost" onClick={onCancel} disabled={loading}>Cancel</Button>
        <Button variant="danger" onClick={onConfirm} loading={loading}>{confirmLabel}</Button>
      </div>
    </dialog>
  );
}
