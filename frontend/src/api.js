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
const auth = (token, extra = {}) => ({ Authorization: `Bearer ${token}`, ...extra })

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
  updateItem: (id, body) => request(bases.item, `/api/items/${id}`, { method: 'PUT', body: json(body) }),
  updateInventory: (id, inventory) => request(bases.item, `/api/items/${id}/inventory`, { method: 'PUT', body: json({ inventory }) }),

  createOrder: (body, token) => request(bases.order, '/api/orders', { method: 'POST', headers: auth(token), body: json(body) }),
  getOrder: (id, token) => request(bases.order, `/api/orders/${id}`, { headers: auth(token) }),
  getOrdersByAccount: (accountId, token) => request(bases.order, `/api/orders/account/${accountId}`, { headers: auth(token) }),
  updateOrder: (id, quantity, token) => request(bases.order, `/api/orders/${id}`, { method: 'PUT', headers: auth(token), body: json({ quantity }) }),
  cancelOrder: (id, token) => request(bases.order, `/api/orders/${id}/cancel`, { method: 'PUT', headers: auth(token) }),

  submitPayment: (body, idempotencyKey, token) => request(bases.payment, '/api/payments', {
    method: 'POST',
    headers: auth(token, { 'Idempotency-Key': idempotencyKey }),
    body: json(body),
  }),
  getPayment: (paymentId, token) => request(bases.payment, `/api/payments/${paymentId}`, { headers: auth(token) }),
  getPaymentByOrder: (orderId, token) => request(bases.payment, `/api/payments/order/${orderId}`, { headers: auth(token) }),
  updatePayment: (paymentId, body, token) => request(bases.payment, `/api/payments/${paymentId}`, { method: 'PUT', headers: auth(token), body: json(body) }),
  refundPayment: (paymentId, token) => request(bases.payment, `/api/payments/${paymentId}/refund`, { method: 'PUT', headers: auth(token) }),

  chat: (message) => request(bases.assistant, '/api/chat', { method: 'POST', body: json({ message }) }),
  assistantHealth: () => request(bases.assistant, '/health'),
}
