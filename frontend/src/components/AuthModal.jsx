import AuthPanel from './AuthPanel.jsx'

export default function AuthModal({ open, user, onClose, onLogin, onRegister, onLogout, busy, error }) {
  if (!open) return null

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <section className="auth-modal" role="dialog" aria-modal="true" aria-label="Account login" onMouseDown={(event) => event.stopPropagation()}>
        <button className="modal-close" onClick={onClose} aria-label="Close account dialog">×</button>
        <AuthPanel user={user} onLogin={onLogin} onRegister={onRegister} onLogout={onLogout} busy={busy} error={error} />
      </section>
    </div>
  )
}
