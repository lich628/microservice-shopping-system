import { useEffect, useRef, useState } from 'react'

const profileForm = (profile, user) => ({
  email: profile?.email || user?.email || '',
  name: profile?.name || user?.name || '',
  password: '',
  shippingAddress: profile?.shippingAddress || '',
  billingAddress: profile?.billingAddress || '',
  paymentMethod: profile?.paymentMethod || 'CARD',
})

export default function AccountMenu({ user, profile, busy, error, onSave, onLogout, onOpenAuth }) {
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState(() => profileForm(profile, user))
  const menuRef = useRef(null)

  useEffect(() => {
    setForm(profileForm(profile, user))
  }, [profile, user])

  useEffect(() => {
    if (!open) return undefined
    const closeOnOutsideClick = (event) => {
      if (!menuRef.current?.contains(event.target)) {
        setOpen(false)
        setEditing(false)
      }
    }
    document.addEventListener('pointerdown', closeOnOutsideClick)
    return () => document.removeEventListener('pointerdown', closeOnOutsideClick)
  }, [open])

  if (!user) {
    return (
      <button className="account-summary" onClick={onOpenAuth} type="button">
        <small>Hello, sign in</small>
        <strong>Account & login</strong>
      </button>
    )
  }

  const submit = async (event) => {
    event.preventDefault()
    const payload = { ...form }
    if (!payload.password) delete payload.password
    await onSave(payload)
    setEditing(false)
  }

  return (
    <div className="account-menu" ref={menuRef}>
      <button className="account-summary" onClick={() => setOpen((value) => !value)} type="button">
        <small>Hello, {(profile?.name || user.name)?.split(' ')[0] || 'shopper'}</small>
        <strong>Your account ▾</strong>
      </button>
      {open && (
        <div className="account-dropdown">
          <div className="account-dropdown-head">
            <div className="avatar">{(profile?.name || user.name)?.[0]?.toUpperCase() || 'U'}</div>
            <div>
              <strong>{profile?.name || user.name}</strong>
              <span>{profile?.email || user.email}</span>
              <small>Account #{user.accountId}</small>
            </div>
          </div>

          {!editing ? (
            <>
              <dl className="mini-details">
                <div><dt>Shipping</dt><dd>{profile?.shippingAddress || 'Not set'}</dd></div>
                <div><dt>Billing</dt><dd>{profile?.billingAddress || 'Not set'}</dd></div>
                <div><dt>Payment</dt><dd>{profile?.paymentMethod || 'Not set'}</dd></div>
              </dl>
              {error && <p className="error-message">{error}</p>}
              <div className="button-row">
                <button className="button secondary" onClick={() => setEditing(true)} type="button">Edit profile</button>
                <button className="button danger" onClick={() => { setOpen(false); onLogout() }} type="button">Log out</button>
              </div>
            </>
          ) : (
            <form className="stack-form" onSubmit={submit}>
              <label>Email<input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
              <label>Name<input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
              <label>New password<input minLength="6" placeholder="Leave blank to keep current password" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></label>
              <label>Shipping address<input value={form.shippingAddress} onChange={(e) => setForm({ ...form, shippingAddress: e.target.value })} /></label>
              <label>Billing address<input value={form.billingAddress} onChange={(e) => setForm({ ...form, billingAddress: e.target.value })} /></label>
              <label>Payment method<select value={form.paymentMethod} onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}><option value="CARD">Card</option><option value="PAYPAL">PayPal</option><option value="DEMO_WALLET">Demo wallet</option></select></label>
              {error && <p className="error-message">{error}</p>}
              <div className="button-row">
                <button className="button primary" disabled={busy} type="submit">{busy ? 'Saving…' : 'Save'}</button>
                <button className="button secondary" onClick={() => setEditing(false)} type="button">Cancel</button>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  )
}
