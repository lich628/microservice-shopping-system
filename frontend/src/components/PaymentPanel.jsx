import { useEffect, useState } from 'react'

export default function PaymentPanel({ order, payment, profile, onPay, busy, error }) {
  const [method, setMethod] = useState('CARD')
  const canPay = order?.status === 'CREATED' && !payment
  const statusTone = payment?.status ? String(payment.status).toLowerCase() : ''
  const defaultMethod = profile?.paymentMethod || method

  useEffect(() => {
    if (profile?.paymentMethod) setMethod(profile.paymentMethod)
  }, [profile?.paymentMethod])
  return (
    <section className="panel payment-panel">
      <div className="panel-heading"><div><span className="eyebrow">PAYMENT</span><h2>Payment service</h2></div>{payment && <span className={`status-badge ${statusTone}`}>{payment.status}</span>}</div>
      {!order ? <div className="panel-empty"><span>◫</span><p>Create an order before submitting payment.</p></div> : <>
        <label>Payment method<select value={method || defaultMethod} onChange={(e) => setMethod(e.target.value)} disabled={!canPay}><option value="CARD">Card</option><option value="PAYPAL">PayPal</option><option value="DEMO_WALLET">Demo wallet</option></select></label>
        <div className="payment-amount"><span>Amount due</span><strong>${Number(order.totalAmount).toFixed(2)}</strong></div>
        {payment && <dl className="details-list"><div><dt>Payment ID</dt><dd>#{payment.id}</dd></div><div><dt>Transaction</dt><dd className="mono">{payment.transactionId}</dd></div></dl>}
        {payment?.status === 'SUCCESS' && <p className="success-message">Payment succeeded. The order status will update to PAID after the order service consumes the payment event.</p>}
        {payment?.status === 'REFUNDED' && <p className="notice">Payment is marked REFUNDED. In the current backend, refund does not change order status or restore item inventory.</p>}
        {order.status === 'CANCELLED' && <p className="notice">Cancelled orders cannot be paid.</p>}
        {error && <p className="error-message">{error}</p>}
        <div className="button-row"><button className="button primary" disabled={busy || !canPay} onClick={() => onPay(method || defaultMethod)}>{busy ? 'Processing…' : payment ? 'Payment submitted' : 'Pay order'}</button></div>
        <p className="fine-print">Each payment uses a unique Idempotency-Key. Payment lookup and refund controls are available in Admin Demo Tools because they are demo/debug operations in this backend.</p>
      </>}
    </section>
  )
}
