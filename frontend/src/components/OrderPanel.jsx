import { useEffect, useState } from 'react'

export default function OrderPanel({ order, onCancel, onUpdateQuantity, busy, error }) {
  const [nextQuantity, setNextQuantity] = useState(1)
  const canCancel = order?.status === 'CREATED'
  const canUpdate = order?.status === 'CREATED'
  const statusTone = order?.status ? String(order.status).toLowerCase() : ''

  useEffect(() => {
    if (order?.quantity) setNextQuantity(order.quantity)
  }, [order?.id, order?.quantity])

  return (
    <section className="panel" id="order">
      <div className="panel-heading"><div><span className="eyebrow">ORDER</span><h2>Order management</h2></div>{order && <span className={`status-badge ${statusTone}`}>{order.status}</span>}</div>
      {!order ? <div className="panel-empty"><span>▤</span><p>Your created order will appear here.</p></div> : <>
        <dl className="details-list"><div><dt>Order ID</dt><dd className="mono">{order.id}</dd></div><div><dt>Item</dt><dd>{order.itemName}</dd></div><div><dt>Quantity</dt><dd>{order.quantity}</dd></div><div><dt>Total</dt><dd>${Number(order.totalAmount).toFixed(2)}</dd></div></dl>
        {order.status === 'CREATED' && <p className="notice">You can update quantity or cancel before payment. Inventory is adjusted immediately when quantity changes.</p>}
        {order.status === 'PAID' && <p className="success-message">This order is paid. The payment service has confirmed the transaction and the order service marked it as PAID.</p>}
        {order.status === 'CANCELLED' && <p className="notice">This order is cancelled. Reserved inventory has been released.</p>}
        {order.status === 'REFUNDED' && <p className="notice">This order is refunded. Inventory was restored after the refund event was consumed.</p>}
        {error && <p className="error-message">{error}</p>}
        <div className="order-edit-row">
          <label className="quantity-control compact">New quantity<input min="1" type="number" value={nextQuantity} disabled={!canUpdate} onChange={(event) => setNextQuantity(Number(event.target.value))} /></label>
          <button className="button secondary" disabled={busy || !canUpdate || nextQuantity < 1 || nextQuantity === order.quantity} onClick={() => onUpdateQuantity(nextQuantity)} type="button">Update order</button>
        </div>
        <div className="button-row"><button className="button danger" disabled={busy || !canCancel} onClick={onCancel}>Cancel order</button></div>
      </>}
    </section>
  )
}
