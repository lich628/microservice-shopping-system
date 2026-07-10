const shortId = (id) => id ? `${String(id).slice(0, 8)}…` : '—'
const paymentStatusForOrder = (order, payment) => {
  if (order.status === 'CANCELLED' && payment?.status === 'PENDING') return 'CANCELLED'
  return payment?.status || 'none'
}

export default function OrderHistoryPanel({ user, orders, busy, error, onRefresh, onSelect }) {
  return (
    <section className="panel order-history-panel" id="history">
      <div className="panel-heading">
        <div>
          <span className="eyebrow">ORDER HISTORY</span>
          <h2>Recent orders</h2>
        </div>
        <button className="button secondary compact-button" disabled={!user || busy} onClick={onRefresh}>Refresh</button>
      </div>
      {!user && <div className="panel-empty"><span>↪</span><p>Sign in to see your recent orders.</p></div>}
      {user && error && <p className="error-message">{error}</p>}
      {user && !error && orders.length === 0 && <div className="panel-empty"><span>▢</span><p>No recent orders for this account yet.</p></div>}
      {user && orders.length > 0 && (
        <div className="history-list">
          {orders.map((entry) => (
            <button className="history-row" key={entry.order.id} onClick={() => onSelect(entry)} type="button">
              <span>
                <strong>{entry.order.itemName}</strong>
                <small>{shortId(entry.order.id)} · Qty {entry.order.quantity}</small>
              </span>
              <span>
                <b className={`status-badge ${String(entry.order.status).toLowerCase()}`}>{entry.order.status}</b>
                <small>${Number(entry.order.totalAmount).toFixed(2)} · Payment {paymentStatusForOrder(entry.order, entry.payment)}</small>
              </span>
            </button>
          ))}
        </div>
      )}
      <p className="fine-print">Loaded from the order-service Cassandra query table keyed by account ID.</p>
    </section>
  )
}
