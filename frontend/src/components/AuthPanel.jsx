import { useState } from 'react'

const emptyRegister = { name: '', email: '', password: '', shippingAddress: '', billingAddress: '', paymentMethod: 'CARD' }

export default function AuthPanel({ user, onLogin, onRegister, onLogout, busy, error }) {
  const [mode, setMode] = useState('login')
  const [login, setLogin] = useState({ email: '', password: '' })
  const [register, setRegister] = useState(emptyRegister)

  if (user) {
    return (
      <section className="panel auth-panel" id="account">
        <div className="panel-heading"><div><span className="eyebrow">ACCOUNT</span><h2>Welcome back, {user.name}</h2></div><span className="status-dot online">Signed in</span></div>
        <div className="account-card"><div className="avatar">{user.name?.[0]?.toUpperCase() || 'U'}</div><div><strong>{user.name}</strong><span>{user.email}</span><span>Account #{user.accountId}</span></div></div>
        <button className="button secondary full" onClick={onLogout}>Log out</button>
      </section>
    )
  }

  const submit = (event) => {
    event.preventDefault()
    mode === 'login' ? onLogin(login) : onRegister(register, () => {
      setLogin({ email: register.email, password: register.password })
      setMode('login')
    })
  }

  return (
    <section className="panel auth-panel" id="account">
      <div className="panel-heading"><div><span className="eyebrow">ACCOUNT</span><h2>{mode === 'login' ? 'Sign in to checkout' : 'Create your account'}</h2></div></div>
      <div className="tabs">
        <button className={mode === 'login' ? 'active' : ''} onClick={() => setMode('login')}>Login</button>
        <button className={mode === 'register' ? 'active' : ''} onClick={() => setMode('register')}>Register</button>
      </div>
      <form className="stack-form" onSubmit={submit}>
        {mode === 'register' && <label>Full name<input required value={register.name} onChange={(e) => setRegister({ ...register, name: e.target.value })} placeholder="Alex Johnson" /></label>}
        <label>Email<input required type="email" value={mode === 'login' ? login.email : register.email} onChange={(e) => mode === 'login' ? setLogin({ ...login, email: e.target.value }) : setRegister({ ...register, email: e.target.value })} placeholder="alex@example.com" /></label>
        <label>Password<input required minLength={mode === 'register' ? 6 : undefined} type="password" value={mode === 'login' ? login.password : register.password} onChange={(e) => mode === 'login' ? setLogin({ ...login, password: e.target.value }) : setRegister({ ...register, password: e.target.value })} placeholder="At least 6 characters" /></label>
        {mode === 'register' && <>
          <label>Shipping address<input value={register.shippingAddress} onChange={(e) => setRegister({ ...register, shippingAddress: e.target.value })} placeholder="123 Market Street" /></label>
          <label>Billing address<input value={register.billingAddress} onChange={(e) => setRegister({ ...register, billingAddress: e.target.value })} placeholder="Same as shipping" /></label>
        </>}
        {error && <p className={error.startsWith('Account created') ? 'success-message' : 'error-message'}>{error}</p>}
        <button className="button primary full" disabled={busy}>{busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}</button>
      </form>
    </section>
  )
}
