import AccountMenu from './AccountMenu.jsx'

export default function Header({ user, profile, search, onSearch, onLogout, onAccountClick, onProfileSave, accountBusy, accountError }) {
  return (
    <header className="topbar">
      <a className="brand" href="#home" aria-label="Chuwa Shop home">
        <span className="brand-mark">C</span>
        <span>Chuwa <strong>Shop</strong></span>
      </a>
      <label className="search-box">
        <span className="sr-only">Search products</span>
        <input value={search} onChange={(event) => onSearch(event.target.value)} placeholder="Search Chuwa Shop" />
        <span className="search-button" aria-hidden="true">⌕</span>
      </label>
      <AccountMenu user={user} profile={profile} busy={accountBusy} error={accountError} onSave={onProfileSave} onLogout={onLogout} onOpenAuth={onAccountClick} />
    </header>
  )
}
