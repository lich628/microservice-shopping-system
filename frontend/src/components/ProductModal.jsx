function metadataRows(metadata) {
  return Object.entries(metadata || {})
}

export default function ProductModal({ item, onClose, onSelect }) {
  if (!item) return null
  const image = item.pictureUrls?.[0]
  const inStock = Number(item.inventory) > 0

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <section className="product-modal" role="dialog" aria-modal="true" aria-label={`${item.name} details`} onMouseDown={(event) => event.stopPropagation()}>
        <button className="modal-close" onClick={onClose} aria-label="Close product details">×</button>
        <div className="product-modal-image">
          {image ? <img src={image} alt={item.name} /> : <div className="image-placeholder"><span>CS</span><small>Image unavailable</small></div>}
        </div>
        <div className="product-modal-body">
          <span className="eyebrow">PRODUCT DETAIL</span>
          <h2>{item.name}</h2>
          <p className="modal-price">${Number(item.unitPrice).toFixed(2)}</p>
          <p className={`inventory ${inStock ? '' : 'out'}`}>{inStock ? `${item.inventory} available now` : 'Out of stock'}</p>
          <dl className="details-list">
            <div><dt>Item ID</dt><dd className="mono">{item.id}</dd></div>
            <div><dt>UPC</dt><dd>{item.upc || '—'}</dd></div>
            {metadataRows(item.metadata).map(([key, value]) => (
              <div key={key}><dt>{key}</dt><dd>{String(value)}</dd></div>
            ))}
          </dl>
          <div className="button-row">
            <button className="button primary" disabled={!inStock} onClick={() => onSelect(item)}>Use for checkout</button>
            <button className="button secondary" onClick={onClose}>Keep browsing</button>
          </div>
          <p className="fine-print">This demo backend supports one selected item per order with quantity.</p>
        </div>
      </section>
    </div>
  )
}
