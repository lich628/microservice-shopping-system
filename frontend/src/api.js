const bases = {
  account: import.meta.env.VITE_ACCOUNT_API || '/account-api',
  item: import.meta.env.VITE_ITEM_API || '/item-api',
  order: import.meta.env.VITE_ORDER_API || '/order-api',
  payment: import.meta.env.VITE_PAYMENT_API || '/payment-api',
  assistant: import.meta.env.VITE_ASSISTANT_API || '/assistant-api',
}

async function request(base, path, options = {}) {
  const response = await fetch(`${base}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
  })

  const contentType = response.headers.get('content-type') || ''
  const payload = contentType.includes('application/json')
    ? await response.json()
    : await response.text()

  if (!response.ok) {
    const message = payload?.message || payload?.error || (typeof payload === 'string' && payload) || `Request failed (${response.status})`
    throw new Error(message)
  }
  return payload
}

const json = (body) => JSON.stringify(body)

export const api = {
  register: (body) => request(bases.account, '/api/accounts/register', { method: 'POST', body: json(body) }),
  login: (body) => request(bases.account, '/api/accounts/login', { method: 'POST', body: json(body) }),
  getAccount: (id, token) => request(bases.account, `/api/accounts/${id}`, { headers: { Authorization: `Bearer ${token}` } }),
  updateAccount: (id, token, body) => request(bases.account, `/api/accounts/${id}`, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${token}` },
    body: json(body),
  }),

  getItems: () => request(bases.item, '/api/items'),
  getItem: (id) => request(bases.item, `/api/items/${id}`),
  createItem: (body) => request(bases.item, '/api/items', { method: 'POST', body: json(body) }),
  updateInventory: (id, inventory) => request(bases.item, `/api/items/${id}/inventory`, { method: 'PUT', body: json({ inventory }) }),

  createOrder: (body) => request(bases.order, '/api/orders', { method: 'POST', body: json(body) }),
  getOrder: (id) => request(bases.order, `/api/orders/${id}`),
  updateOrder: (id, quantity) => request(bases.order, `/api/orders/${id}`, { method: 'PUT', body: json({ quantity }) }),
  cancelOrder: (id) => request(bases.order, `/api/orders/${id}/cancel`, { method: 'PUT' }),

  submitPayment: (body, idempotencyKey) => request(bases.payment, '/api/payments', {
    method: 'POST',
    headers: { 'Idempotency-Key': idempotencyKey },
    body: json(body),
  }),
  getPayment: (paymentId) => request(bases.payment, `/api/payments/${paymentId}`),
  getPaymentByOrder: (orderId) => request(bases.payment, `/api/payments/order/${orderId}`),
  updatePayment: (paymentId, body) => request(bases.payment, `/api/payments/${paymentId}`, { method: 'PUT', body: json(body) }),
  refundPayment: (paymentId) => request(bases.payment, `/api/payments/${paymentId}/refund`, { method: 'PUT' }),

  chat: (message) => request(bases.assistant, '/api/chat', { method: 'POST', body: json({ message }) }),
  assistantHealth: () => request(bases.assistant, '/health'),
}
