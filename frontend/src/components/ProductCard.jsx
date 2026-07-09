import { useState } from 'react'

function metadataText(metadata) {
  if (!metadata || !Object.keys(metadata).length) return 'Everyday essential'
  return Object.entries(metadata).slice(0, 3).map(([key, value]) => `${key}: ${String(value)}`).join(' · ')
}

export default function ProductCard({ item, selected, onSelect, onInspect }) {
  const [imageFailed, setImageFailed] = useState(false)
  const image = item.pictureUrls?.[0]
  const inStock = item.inventory > 0
  return (
    <article className={`product-card ${selected ? 'selected' : ''}`}>
      <button className="product-image-wrap product-open" onClick={() => onInspect(item)} type="button">
        {image && !imageFailed ? <img src={image} alt={item.name} onError={() => setImageFailed(true)} /> : <div className="image-placeholder"><span>CS</span><small>Image unavailable</small></div>}
        {selected && <span className="selected-badge">Selected</span>}
      </button>
      <div className="product-body">
        <p className="product-meta">{metadataText(item.metadata)}</p>
        <h3>{item.name}</h3>
        <div className="rating" aria-label="Demo rating"><span>★★★★★</span><small> Featured</small></div>
        <p className="price"><sup>$</sup>{Number(item.unitPrice).toFixed(2)}</p>
        <p className={`inventory ${inStock ? '' : 'out'}`}>{inStock ? `${item.inventory} in stock` : 'Out of stock'}</p>
        <div className="product-actions">
          <button className="button add-button" disabled={!inStock} onClick={() => onSelect(item)}>{selected ? 'Update checkout' : 'Select item'}</button>
          <button className="button secondary" onClick={() => onInspect(item)}>Details</button>
        </div>
      </div>
    </article>
  )
}
