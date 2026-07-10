export default function ConfirmModal({ open, title, message, confirmLabel, cancelLabel = 'Go back', tone = 'primary', busy, onConfirm, onCancel }) {
  if (!open) return null

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onCancel}>
      <section className="confirm-modal" role="dialog" aria-modal="true" aria-label={title} onMouseDown={(event) => event.stopPropagation()}>
        <button className="modal-close" onClick={onCancel} aria-label="Close confirmation">×</button>
        <span className="eyebrow">CONFIRM ACTION</span>
        <h2>{title}</h2>
        <p>{message}</p>
        <div className="button-row">
          <button className={`button ${tone === 'danger' ? 'danger' : 'primary'}`} disabled={busy} onClick={onConfirm} type="button">{busy ? 'Working…' : confirmLabel}</button>
          <button className="button secondary" disabled={busy} onClick={onCancel} type="button">{cancelLabel}</button>
        </div>
      </section>
    </div>
  )
}
