export default function OrderPanel({ order, onCancel, busy, error }) {
  const canCancel = order?.status === 'CREATED'
  const statusTone = order?.status ? String(order.status).toLowerCase() : ''
  return (
    <section className="panel" id="order">
      <div className="panel-heading"><div><span className="eyebrow">ORDER</span><h2>Order management</h2></div>{order && <span className={`status-badge ${statusTone}`}>{order.status}</span>}</div>
      {!order ? <div className="panel-empty"><span>▤</span><p>Your created order will appear here.</p></div> : <>
        <dl className="details-list"><div><dt>Order ID</dt><dd className="mono">{order.id}</dd></div><div><dt>Item</dt><dd>{order.itemName}</dd></div><div><dt>Quantity</dt><dd>{order.quantity}</dd></div><div><dt>Total</dt><dd>${Number(order.totalAmount).toFixed(2)}</dd></div></dl>
        {order.status === 'CREATED' && <p className="notice">Quantity is locked after order creation because the backend reserves inventory immediately when the order is created.</p>}
        {order.status === 'PAID' && <p className="success-message">This order is paid. The payment service has confirmed the transaction and the order service marked it as PAID.</p>}
        {order.status === 'CANCELLED' && <p className="notice">This order is cancelled. Reserved inventory has been released.</p>}
        {order.status === 'REFUNDED' && <p className="notice">This order is refunded. Inventory was restored after the refund event was consumed.</p>}
        {error && <p className="error-message">{error}</p>}
        <div className="button-row"><button className="button danger" disabled={busy || !canCancel} onClick={onCancel}>Cancel order</button></div>
      </>}
    </section>
  )
}
