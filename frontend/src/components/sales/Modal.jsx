import { useEffect, useId } from 'react';
import { X } from 'lucide-react';

export default function Modal({ title, onClose, children }) {
  const titleId = useId();

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  // Close only on a click that starts on the backdrop, so selecting text can't discard a form.
  return (
    <div className="sales-modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sales-modal" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <div className="sales-modal-header">
          <h2 id={titleId}>{title}</h2>
          <button type="button" className="sales-icon-btn" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>
        <div className="sales-modal-body">{children}</div>
      </div>
    </div>
  );
}
