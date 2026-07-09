const navItems = [
  { id: 'home', label: 'Home', description: 'Welcome and quick start', icon: '⌂' },
  { id: 'catalog', label: 'Catalog', description: 'Browse products', icon: '▦' },
  { id: 'checkout', label: 'Checkout', description: 'Create an order', icon: '▣' },
  { id: 'order', label: 'Orders', description: 'Manage current order', icon: '◇' },
  { id: 'history', label: 'History', description: 'Recent local orders', icon: '↺' },
]

export default function SideNav({ onAdminOpen }) {
  const scrollTo = (id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <aside className="side-nav" aria-label="Primary navigation">
      <div className="side-nav-section">
        <span className="side-nav-title">Shop</span>
        {navItems.map((item) => (
          <button className="side-nav-link" key={item.id} onClick={() => scrollTo(item.id)} type="button">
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
