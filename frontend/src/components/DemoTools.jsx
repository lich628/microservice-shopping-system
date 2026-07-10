import { useEffect, useState } from 'react'

const emptyItem = {
  name: '',
  unitPrice: '19.99',
  pictureUrls: '',
  upc: '',
  metadata: 'color=black\ncategory=demo',
  inventory: 10,
}

function metadataObject(text) {
  return text.split('\n').map((line) => line.trim()).filter(Boolean).reduce((current, line) => {
    const [key, ...rest] = line.split('=')
    if (key?.trim()) current[key.trim()] = rest.join('=').trim()
    return current
  }, {})
}

function metadataText(metadata) {
  return Object.entries(metadata || {}).map(([key, value]) => `${key}=${String(value)}`).join('\n')
}

function itemToForm(item) {
  if (!item) return emptyItem
  return {
    name: item.name || '',
    unitPrice: String(item.unitPrice ?? '19.99'),
    pictureUrls: (item.pictureUrls || []).join(', '),
    upc: item.upc || '',
    metadata: metadataText(item.metadata) || emptyItem.metadata,
    inventory: Number(item.inventory || 0),
  }
}

export default function DemoTools({ open, onClose, items, payment, onCreateItem, onUpdateItem, onUpdateInventory, onLookupPayment, onUpdatePayment, onRefundPayment, busy, error }) {
  const [allowed, setAllowed] = useState(false)
  const [tab, setTab] = useState('create')
  const [itemForm, setItemForm] = useState(emptyItem)
  const [selectedItemId, setSelectedItemId] = useState('')
  const [paymentId, setPaymentId] = useState('')
  const [paymentStatus, setPaymentStatus] = useState('SUCCESS')

  const selectedItem = items.find((item) => item.id === selectedItemId)

  useEffect(() => {
    if (!open) setAllowed(false)
  }, [open])

  useEffect(() => {
    if (!selectedItem) return
    setItemForm(itemToForm(selectedItem))
  }, [selectedItemId])

  if (!open) return null

  const itemPayload = () => ({
      name: itemForm.name,
      unitPrice: Number(itemForm.unitPrice),
      pictureUrls: itemForm.pictureUrls ? itemForm.pictureUrls.split(',').map((url) => url.trim()).filter(Boolean) : [],
      upc: itemForm.upc,
      metadata: metadataObject(itemForm.metadata),
      inventory: Number(itemForm.inventory),
    })

  const submitItem = (event) => {
    event.preventDefault()
    onCreateItem(itemPayload()).then(() => {
      setItemForm(emptyItem)
      setSelectedItemId('')
    })
  }

  const submitItemUpdate = (event) => {
    event.preventDefault()
    if (!selectedItem) return
    onUpdateItem(selectedItemId, itemPayload())
  }

  if (!allowed) {
    return (
      <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
        <section className="admin-gate" role="dialog" aria-modal="true" aria-label="Admin tools notice" onMouseDown={(event) => event.stopPropagation()}>
          <button className="modal-close" onClick={onClose} aria-label="Close admin notice">×</button>
          <span className="eyebrow">ADMIN ONLY</span>
          <h2>This area is for administrators only</h2>
          <p>These controls call backend catalog and payment demo APIs directly. Use them during the class demo to create items, adjust inventory, and verify payment states. Regular shoppers do not need this area.</p>
          <div className="button-row">
            <button className="button primary" onClick={() => setAllowed(true)}>I understand, open tools</button>
            <button className="button secondary" onClick={onClose}>Cancel</button>
          </div>
        </section>
      </div>
    )
  }

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <section className="admin-modal" id="admin-tools" role="dialog" aria-modal="true" aria-label="Admin demo tools" onMouseDown={(event) => event.stopPropagation()}>
        <button className="modal-close" onClick={onClose} aria-label="Close admin tools">×</button>
        <div className="panel-heading">
          <div>
            <span className="eyebrow">ADMIN DEMO TOOLS</span>
            <h2>Manage demo catalog and payment state</h2>
          </div>
        </div>
        <div className="tabs admin-tabs">
          <button className={tab === 'create' ? 'active' : ''} onClick={() => setTab('create')}>Create item</button>
          <button className={tab === 'inventory' ? 'active' : ''} onClick={() => setTab('inventory')}>Edit item</button>
          <button className={tab === 'payment' ? 'active' : ''} onClick={() => setTab('payment')}>Payment tools</button>
        </div>

        {tab === 'create' && (
          <form className="admin-form-grid" onSubmit={submitItem}>
            <div className="stack-form">
              <h3>Create new item</h3>
              <label>Name<input required value={itemForm.name} onChange={(e) => setItemForm({ ...itemForm, name: e.target.value })} /></label>
              <label>Price<input required type="number" step="0.01" min="0.01" value={itemForm.unitPrice} onChange={(e) => setItemForm({ ...itemForm, unitPrice: e.target.value })} /></label>
              <label>UPC<input required value={itemForm.upc} onChange={(e) => setItemForm({ ...itemForm, upc: e.target.value })} /></label>
              <label>Inventory<input type="number" min="0" value={itemForm.inventory} onChange={(e) => setItemForm({ ...itemForm, inventory: e.target.value })} /></label>
            </div>
            <div className="stack-form">
              <h3>Media and metadata</h3>
              <label>Image URLs<input value={itemForm.pictureUrls} onChange={(e) => setItemForm({ ...itemForm, pictureUrls: e.target.value })} placeholder="comma separated" /></label>
              <label>Metadata<textarea value={itemForm.metadata} onChange={(e) => setItemForm({ ...itemForm, metadata: e.target.value })} /></label>
              <button className="button primary" disabled={busy} type="submit">{busy ? 'Creating…' : 'Create item'}</button>
              <p className="fine-print">Format metadata as one key=value pair per line.</p>
            </div>
          </form>
        )}

        {tab === 'inventory' && (
          <form className="admin-form-grid" onSubmit={submitItemUpdate}>
            <div className="stack-form">
              <h3>Select item</h3>
              <label>Item<select value={selectedItemId} onChange={(e) => setSelectedItemId(e.target.value)}><option value="">Choose item</option>{items.map((item) => <option value={item.id} key={item.id}>{item.name} · {item.inventory} in stock</option>)}</select></label>
              {selectedItem && <dl className="details-list"><div><dt>ID</dt><dd className="mono">{selectedItem.id}</dd></div><div><dt>UPC</dt><dd>{selectedItem.upc}</dd></div><div><dt>Price</dt><dd>${Number(selectedItem.unitPrice).toFixed(2)}</dd></div></dl>}
              <label>Name<input required disabled={!selectedItem} value={itemForm.name} onChange={(e) => setItemForm({ ...itemForm, name: e.target.value })} /></label>
              <label>Price<input required disabled={!selectedItem} type="number" step="0.01" min="0.01" value={itemForm.unitPrice} onChange={(e) => setItemForm({ ...itemForm, unitPrice: e.target.value })} /></label>
              <label>UPC<input required disabled={!selectedItem} value={itemForm.upc} onChange={(e) => setItemForm({ ...itemForm, upc: e.target.value })} /></label>
            </div>
            <div className="stack-form">
              <h3>Edit product details</h3>
              <label>Inventory<input disabled={!selectedItem} type="number" min="0" value={itemForm.inventory} onChange={(e) => setItemForm({ ...itemForm, inventory: e.target.value })} /></label>
              <label>Image URLs<input disabled={!selectedItem} value={itemForm.pictureUrls} onChange={(e) => setItemForm({ ...itemForm, pictureUrls: e.target.value })} placeholder="comma separated" /></label>
              <label>Metadata<textarea disabled={!selectedItem} value={itemForm.metadata} onChange={(e) => setItemForm({ ...itemForm, metadata: e.target.value })} /></label>
              <button className="button primary" disabled={busy || !selectedItem} type="submit">{busy ? 'Saving…' : 'Save item changes'}</button>
              <button className="button secondary" disabled={busy || !selectedItem} onClick={() => onUpdateInventory(selectedItemId, Number(itemForm.inventory))} type="button">Update inventory only</button>
              <p className="fine-print">Full item edits call item-service PUT /api/items/{'{id}'}. Inventory-only updates are kept as a quick demo shortcut.</p>
            </div>
          </form>
        )}

        {tab === 'payment' && (
          <div className="admin-form-grid">
            <div className="stack-form">
              <h3>Lookup payment</h3>
              <label>Payment ID<input value={paymentId} onChange={(e) => setPaymentId(e.target.value)} placeholder={payment?.id || 'payment id'} /></label>
              <button className="button secondary" disabled={busy || !paymentId} onClick={() => onLookupPayment(paymentId)} type="button">Lookup by payment ID</button>
              {payment && <dl className="details-list"><div><dt>ID</dt><dd>#{payment.id}</dd></div><div><dt>Status</dt><dd>{payment.status}</dd></div><div><dt>Amount</dt><dd>${Number(payment.amount).toFixed(2)}</dd></div></dl>}
            </div>
            <div className="stack-form">
              <h3>Update current payment</h3>
              <label>Status<select value={paymentStatus} onChange={(e) => setPaymentStatus(e.target.value)}><option value="PENDING">PENDING</option><option value="SUCCESS">SUCCESS</option><option value="CANCELLED">CANCELLED</option><option value="REFUNDED">REFUNDED</option></select></label>
              <button className="button secondary" disabled={busy || !payment} onClick={() => onUpdatePayment({ status: paymentStatus })} type="button">Update current payment</button>
              <button className="button secondary" disabled={busy || payment?.status !== 'SUCCESS'} onClick={onRefundPayment} type="button">Refund current payment</button>
              <p className="fine-print">These are demo/admin API surfaces. The normal refund endpoint publishes a refund event so the order service can mark the order REFUNDED and restore inventory.</p>
            </div>
          </div>
        )}
        {error && <p className="error-message">{error}</p>}
      </section>
    </div>
  )
}
