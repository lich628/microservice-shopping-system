export default function CheckoutPanel({ item, quantity, setQuantity, user, order, onCreate, onSignIn, onClose, busy, error }) {
  const total = item ? Number(item.unitPrice) * quantity : 0
  const maxQuantity = Math.max(0, Math.min(Number(item?.inventory || 0), 10))
  return (
    <section className="panel checkout-panel" id="checkout">
      <div className="panel-heading">
        <div><span className="eyebrow">CHECKOUT</span><h2>Review checkout</h2></div>
        <div className="panel-actions">
          <span className="step-pill">1 item limit</span>
          {onClose && <button className="modal-close inline-close" onClick={onClose} type="button" aria-label="Close checkout">×</button>}
        </div>
      </div>
      <ol className="checkout-steps">
        <li className={user ? 'done' : 'current'}>Sign in</li>
        <li className={item ? 'done' : user ? 'current' : ''}>Select item</li>
        <li className={order ? 'done' : item && user ? 'current' : ''}>Create order</li>
        <li className={order?.status === 'PAID' ? 'done' : order ? 'current' : ''}>Pay</li>
      </ol>
      {!item ? <div className="panel-empty"><span>◇</span><p>Select a product from the catalog to begin.</p></div> : <>
        <div className="checkout-item">
          <div className="mini-image">{item.pictureUrls?.[0] ? <img src={item.pictureUrls[0]} alt="" /> : item.name[0]}</div>
          <div><strong>{item.name}</strong><span>${Number(item.unitPrice).toFixed(2)} each</span><span>{item.inventory} available</span></div>
        </div>
        <label className="quantity-control">Quantity<select value={quantity} onChange={(e) => setQuantity(Number(e.target.value))}>{Array.from({ length: maxQuantity }, (_, i) => i + 1).map((n) => <option key={n}>{n}</option>)}</select></label>
        <div className="order-total"><span>Order total</span><strong>${total.toFixed(2)}</strong></div>
        {!user && <p className="notice">Sign in before creating an order. <button className="inline-link" onClick={onSignIn} type="button">Open login</button></p>}
        {order && <p className="notice">Creating a new order will replace the current active order view after it succeeds.</p>}
        {error && <p className="error-message">{error}</p>}
        <button className="button primary full" disabled={!user || busy || item.inventory < quantity || maxQuantity < 1} onClick={onCreate}>{busy ? 'Creating order…' : 'Create order'}</button>
      </>}
    </section>
  )
}
