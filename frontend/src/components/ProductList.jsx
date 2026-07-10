import ProductCard from './ProductCard.jsx'

export default function ProductList({ items, selectedItem, onSelect, onInspect, loading, error, onRetry, search }) {
  return (
    <section id="catalog" className="catalog-section">
      <div className="section-title"><div><span className="eyebrow">BROWSE</span><h1>{search ? `Results for “${search}”` : 'Browse products'}</h1><p>Use Select to open checkout, or Details to inspect the item first.</p></div><span className="result-count">{items.length} item{items.length === 1 ? '' : 's'}</span></div>
      {loading && <div className="product-grid">{[1, 2, 3, 4].map((n) => <div className="product-card skeleton" key={n}><div /><span /><span /><span /></div>)}</div>}
      {!loading && error && <div className="empty-state"><h3>Catalog unavailable</h3><p>{error}</p><button className="button primary" onClick={onRetry}>Try again</button></div>}
      {!loading && !error && items.length === 0 && <div className="empty-state"><h3>No products found</h3><p>Try a broader product name or metadata term.</p></div>}
      {!loading && !error && <div className="product-grid">{items.map((item) => <ProductCard key={item.id} item={item} selected={selectedItem?.id === item.id} onSelect={onSelect} onInspect={onInspect} />)}</div>}
    </section>
  )
}
