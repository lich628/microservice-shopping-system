const navItems = [
  { id: 'browse', label: 'Browse', description: 'Find and select products', icon: '▦' },
  { id: 'orders', label: 'Review Orders', description: 'Manage, pay, and review history', icon: '◇' },
]

export default function SideNav({ activePage, onPageChange, onAdminOpen }) {
  return (
    <aside className="side-nav" aria-label="Primary navigation">
      <div className="side-nav-section">
        <span className="side-nav-title">Shop</span>
        {navItems.map((item) => (
          <button className={`side-nav-link ${activePage === item.id ? 'active' : ''}`} key={item.id} onClick={() => onPageChange(item.id)} type="button">
            <span>{item.icon}</span>
            <strong>{item.label}</strong>
            <small>{item.description}</small>
          </button>
        ))}
      </div>

      <div className="side-nav-bottom">
        <span className="side-nav-title">Demo</span>
        <button className="side-nav-link admin-link" onClick={onAdminOpen} type="button">
          <span>⚙</span>
          <strong>Admin Tools</strong>
          <small>Create items and adjust inventory</small>
        </button>
      </div>
    </aside>
  )
}
