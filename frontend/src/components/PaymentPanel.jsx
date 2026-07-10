import { useEffect, useState } from 'react'

export default function PaymentPanel({ order, payment, profile, onPay, onRefund, busy, error }) {
  const [method, setMethod] = useState('CARD')
  const effectivePayment = order?.status === 'CANCELLED' && payment?.status === 'PENDING'
    ? { ...payment, status: 'CANCELLED' }
    : payment
  const canPay = order?.status === 'CREATED' && (!effectivePayment || effectivePayment.status === 'PENDING')
  const canRefund = order?.status === 'PAID' && effectivePayment?.status === 'SUCCESS'
  const statusTone = effectivePayment?.status ? String(effectivePayment.status).toLowerCase() : ''
  const defaultMethod = profile?.paymentMethod || method

  useEffect(() => {
    if (profile?.paymentMethod) setMethod(profile.paymentMethod)
  }, [profile?.paymentMethod])
  return (
    <section className="panel payment-panel">
      <div className="panel-heading"><div><span className="eyebrow">PAYMENT</span><h2>Payment service</h2></div>{effectivePayment && <span className={`status-badge ${statusTone}`}>{effectivePayment.status}</span>}</div>
      {!order ? <div className="panel-empty"><span>◫</span><p>Create an order before submitting payment.</p></div> : <>
        <label>Payment method<select value={method || defaultMethod} onChange={(e) => setMethod(e.target.value)} disabled={!canPay}><option value="CARD">Card</option><option value="PAYPAL">PayPal</option><option value="DEMO_WALLET">Demo wallet</option></select></label>
        <div className="payment-amount"><span>Amount due</span><strong>${Number(order.totalAmount).toFixed(2)}</strong></div>
        {effectivePayment && <dl className="details-list"><div><dt>Payment ID</dt><dd>#{effectivePayment.id}</dd></div><div><dt>Transaction</dt><dd className="mono">{effectivePayment.transactionId}</dd></div></dl>}
        {effectivePayment?.status === 'PENDING' && <p className="notice">A pending payment was prepared when the order was created. Choose a method and submit payment to continue.</p>}
        {effectivePayment?.status === 'SUCCESS' && <p className="success-message">Payment succeeded. The order status will update to PAID after the order service consumes the payment event.</p>}
        {effectivePayment?.status === 'REFUNDED' && <p className="notice">Payment is marked REFUNDED. The order service will mark the order REFUNDED and restore inventory after it consumes the refund event.</p>}
        {effectivePayment?.status === 'CANCELLED' && <p className="notice">Payment was cancelled because the order was cancelled before checkout.</p>}
        {order.status === 'CANCELLED' && <p className="notice">Cancelled orders cannot be paid.</p>}
        {error && <p className="error-message">{error}</p>}
        <div className="button-row">
          <button className="button primary" disabled={busy || !canPay} onClick={() => onPay(method || defaultMethod)}>{busy ? 'Processing…' : canPay ? 'Pay order' : 'Payment submitted'}</button>
          <button className="button secondary" disabled={busy || !canRefund} onClick={onRefund}>Refund</button>
        </div>
        <p className="fine-print">Each payment uses a unique Idempotency-Key. Refund is available after an order is PAID and the payment is SUCCESS.</p>
      </>}
    </section>
  )
}
