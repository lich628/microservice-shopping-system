import { useCallback, useEffect, useMemo, useState } from 'react'
import { api } from './api.js'
import Header from './components/Header.jsx'
import AuthModal from './components/AuthModal.jsx'
import SideNav from './components/SideNav.jsx'
import ProductList from './components/ProductList.jsx'
import ProductModal from './components/ProductModal.jsx'
import CheckoutPanel from './components/CheckoutPanel.jsx'
import OrderPanel from './components/OrderPanel.jsx'
import PaymentPanel from './components/PaymentPanel.jsx'
import OrderHistoryPanel from './components/OrderHistoryPanel.jsx'
import DemoTools from './components/DemoTools.jsx'
import AssistantChat from './components/AssistantChat.jsx'
import ConfirmModal from './components/ConfirmModal.jsx'

const currentOrderKey = (accountId) => `chuwa.currentOrder.${accountId}`
const chatKey = 'chuwa.assistant.messages'

const initialMessages = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(chatKey) || '[]')
    if (Array.isArray(saved) && saved.length) return saved
  } catch {
    // ignore corrupt local chat cache
  }
  return [{ role: 'assistant', text: 'Hi! I can help you explore products, review checkout steps, and explain inventory or payment status.' }]
}

const savedUser = () => {
  const token = localStorage.getItem('token')
  const accountId = localStorage.getItem('accountId')
  if (!token || !accountId) return null
  return {
    token,
    accountId: Number(accountId),
    email: localStorage.getItem('email') || '',
    name: localStorage.getItem('name') || 'Shopper',
  }
}

function storeUser(login) {
  localStorage.setItem('token', login.token)
  localStorage.setItem('accountId', String(login.id))
  localStorage.setItem('email', login.email)
  localStorage.setItem('name', login.name)
  return { token: login.token, accountId: login.id, email: login.email, name: login.name }
}

function rememberOrder(accountId, orderId) {
  if (!accountId || !orderId) return
  localStorage.setItem(currentOrderKey(accountId), String(orderId))
}

function normalizePaymentForOrder(order, payment) {
  if (order?.status === 'CANCELLED' && payment?.status === 'PENDING') {
    return { ...payment, status: 'CANCELLED' }
  }
  return payment
}

export default function App() {
  const [user, setUser] = useState(savedUser)
  const [profile, setProfile] = useState(null)
  const [items, setItems] = useState([])
  const [selectedItem, setSelectedItem] = useState(null)
  const [productDetail, setProductDetail] = useState(null)
  const [quantity, setQuantity] = useState(1)
  const [order, setOrder] = useState(null)
  const [payment, setPayment] = useState(null)
  const [orderHistory, setOrderHistory] = useState([])
  const [search, setSearch] = useState('')
  const [activePage, setActivePage] = useState('browse')
  const [checkoutOpen, setCheckoutOpen] = useState(false)
  const [aiStatus, setAiStatus] = useState('Checking…')
  const [messages, setMessages] = useState(initialMessages)
  const [authModalOpen, setAuthModalOpen] = useState(false)
  const [adminToolsOpen, setAdminToolsOpen] = useState(false)
  const [confirmation, setConfirmation] = useState(null)
  const [loading, setLoading] = useState({ catalog: true, auth: false, profile: false, checkout: false, order: false, payment: false, history: false, chat: false, demo: false })
  const [errors, setErrors] = useState({})

  const setBusy = (key, value) => setLoading((current) => ({ ...current, [key]: value }))
  const setError = (key, value) => setErrors((current) => ({ ...current, [key]: value }))

  const loadItems = useCallback(async () => {
    setBusy('catalog', true); setError('catalog', '')
    try {
      const catalog = await api.getItems()
      setItems(Array.isArray(catalog) ? catalog : [])
      if (!Array.isArray(catalog)) setError('catalog', 'Item service returned an unexpected catalog shape.')
    } catch (error) {
      setError('catalog', error.message)
    } finally {
      setBusy('catalog', false)
    }
  }, [])

  const loadProfile = useCallback(async () => {
    if (!user) return
    setBusy('profile', true); setError('profile', '')
    try {
      const account = await api.getAccount(user.accountId, user.token)
      setProfile(account)
      localStorage.setItem('email', account.email)
      localStorage.setItem('name', account.name)
      setUser((current) => current ? { ...current, email: account.email, name: account.name } : current)
    } catch (error) {
      setError('profile', error.message)
    } finally {
      setBusy('profile', false)
    }
  }, [user?.accountId, user?.token])

  const loadOrderHistory = useCallback(async () => {
    if (!user) return

    setBusy('history', true); setError('history', '')
    try {
      const accountOrders = await api.getOrdersByAccount(user.accountId, user.token)
      const entries = await Promise.all(accountOrders.map(async (currentOrder) => {
        let currentPayment = null
        try {
          currentPayment = normalizePaymentForOrder(currentOrder, await api.getPaymentByOrder(currentOrder.id, user.token))
        } catch {
          currentPayment = null
        }
        return { order: currentOrder, payment: currentPayment }
      }))
      setOrderHistory(entries)
    } catch (error) {
      setError('history', error.message)
    } finally {
      setBusy('history', false)
    }
  }, [user?.accountId, user?.token])

  useEffect(() => {
    loadItems()
    api.assistantHealth().then((health) => setAiStatus(health.status || 'UP')).catch(() => setAiStatus('Unavailable'))
  }, [loadItems])

  useEffect(() => {
    localStorage.setItem(chatKey, JSON.stringify(messages.slice(-30)))
  }, [messages])

  useEffect(() => {
    if (!user) {
      setProfile(null)
      setOrderHistory([])
      return
    }

    loadProfile()
    loadOrderHistory()

    const restoreOrder = async () => {
      const savedOrderId = localStorage.getItem(currentOrderKey(user.accountId))
      if (!savedOrderId) return
      try {
        const currentOrder = await api.getOrder(savedOrderId, user.token)
        setOrder(currentOrder)
        const item = items.find((candidate) => candidate.id === currentOrder.itemId)
        if (item) setSelectedItem(item)
        try {
          setPayment(normalizePaymentForOrder(currentOrder, await api.getPaymentByOrder(savedOrderId, user.token)))
        } catch {
          setPayment(null)
        }
      } catch {
        localStorage.removeItem(currentOrderKey(user.accountId))
      }
    }

    restoreOrder()
  }, [user?.accountId, user?.token, loadProfile, loadOrderHistory, items])

  const filteredItems = useMemo(() => {
    const term = search.trim().toLowerCase()
    if (!term) return items
    return items.filter((item) => `${item.name} ${item.upc || ''} ${JSON.stringify(item.metadata || {})}`.toLowerCase().includes(term))
  }, [items, search])

  const login = async (credentials) => {
    setBusy('auth', true); setError('auth', '')
    try {
      setUser(storeUser(await api.login(credentials)))
      setAuthModalOpen(false)
    } catch (error) {
      setError('auth', error.message)
    } finally {
      setBusy('auth', false)
    }
  }

  const register = async (details, onSuccess) => {
    setBusy('auth', true); setError('auth', '')
    try {
      await api.register(details)
      onSuccess()
      setError('auth', 'Account created. Sign in with your new credentials.')
    } catch (error) {
      setError('auth', error.message)
    } finally {
      setBusy('auth', false)
    }
  }

  const updateProfile = async (details) => {
    if (!user) return
    setBusy('profile', true); setError('profile', '')
    try {
      const updated = await api.updateAccount(user.accountId, user.token, details)
      setProfile(updated)
      localStorage.setItem('name', updated.name)
      localStorage.setItem('email', updated.email)
      setUser((current) => current ? { ...current, name: updated.name, email: updated.email } : current)
    } catch (error) {
      setError('profile', error.message)
    } finally {
      setBusy('profile', false)
    }
  }

  const logout = () => {
    ;['token', 'accountId', 'email', 'name'].forEach((key) => localStorage.removeItem(key))
    setUser(null)
    setProfile(null)
    setOrder(null)
    setPayment(null)
    setOrderHistory([])
  }

  const selectItem = (item) => {
    setSelectedItem(item)
    setProductDetail(null)
    setQuantity(1)
    setCheckoutOpen(true)
    setError('checkout', '')
  }

  const createOrder = async () => {
    if (!user || !selectedItem) return
    setBusy('checkout', true); setError('checkout', '')
    try {
      const created = await api.createOrder({ accountId: user.accountId, itemId: selectedItem.id, quantity }, user.token)
      setOrder(created)
      setPayment(null)
      rememberOrder(user.accountId, created.id)
      await syncPaymentByOrder(created.id, 4)
      await Promise.all([loadItems(), loadOrderHistory()])
      setCheckoutOpen(false)
      setActivePage('orders')
    } catch (error) {
      setError('checkout', error.message)
    } finally {
      setBusy('checkout', false)
    }
  }

  const updateOrderQuantity = async (nextQuantity) => {
    if (!order || !user) return
    setBusy('order', true); setError('order', '')
    try {
      const updated = await api.updateOrder(order.id, nextQuantity, user.token)
      setOrder(updated)
      await Promise.all([loadItems(), loadOrderHistory()])
    } catch (error) {
      setError('order', error.message)
    } finally {
      setBusy('order', false)
    }
  }

  const refreshOrder = async (quiet = false) => {
    if (!order || !user) return null
    if (!quiet) { setBusy('order', true); setError('order', '') }
    try {
      const current = await api.getOrder(order.id, user.token)
      setOrder(current)
      return current
    } catch (error) {
      setError('order', error.message)
      return null
    } finally {
      if (!quiet) setBusy('order', false)
    }
  }

  const syncPaymentByOrder = async (orderId, attempts = 1, targetStatus = null) => {
    if (!user) return null
    for (let attempt = 0; attempt < attempts; attempt += 1) {
      if (attempt > 0) await new Promise((resolve) => setTimeout(resolve, 700))
      try {
        const currentPayment = await api.getPaymentByOrder(orderId, user.token)
        setPayment(currentPayment)
        if (!targetStatus || currentPayment.status === targetStatus) {
          return currentPayment
        }
        continue
      } catch {
        setPayment(null)
      }
    }
    return null
  }

  const cancelOrder = async () => {
    setBusy('order', true); setError('order', '')
    try {
      const cancelled = await api.cancelOrder(order.id, user.token)
      setOrder(cancelled)
      const syncedPayment = await syncPaymentByOrder(cancelled.id, 8, 'CANCELLED')
      setPayment((current) => normalizePaymentForOrder(cancelled, syncedPayment || current))
      await loadOrderHistory()
    } catch (error) {
      setError('order', error.message)
    } finally {
      setBusy('order', false)
    }
  }

  const pay = async (paymentMethod) => {
    if (!order || !user) return
    setBusy('payment', true); setError('payment', '')
    try {
      const key = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`
      const result = await api.submitPayment({ orderId: order.id, accountId: user.accountId, amount: order.totalAmount, paymentMethod }, key, user.token)
      setPayment(result)
      for (let attempt = 0; attempt < 5; attempt += 1) {
        await new Promise((resolve) => setTimeout(resolve, attempt ? 900 : 300))
        const current = await refreshOrder(true)
        if (current?.status === 'PAID') break
      }
      await loadOrderHistory()
    } catch (error) {
      setError('payment', error.message)
    } finally {
      setBusy('payment', false)
    }
  }

  const lookupPaymentById = async (paymentId) => {
    if (!user) {
      setError('demo', 'Sign in before using payment demo tools.')
      return
    }
    setBusy('demo', true); setError('demo', '')
    try {
      setPayment(await api.getPayment(paymentId, user.token))
    } catch (error) {
      setError('demo', error.message)
    } finally {
      setBusy('demo', false)
    }
  }

  const updateCurrentPayment = async ({ status }) => {
    if (!payment || !user) return
    setBusy('demo', true); setError('demo', '')
    try {
      setPayment(await api.updatePayment(payment.id, {
        amount: payment.amount,
        paymentMethod: payment.paymentMethod,
        status,
      }, user.token))
    } catch (error) {
      setError('demo', error.message)
    } finally {
      setBusy('demo', false)
    }
  }

  const refundCurrentPayment = async (feedbackKey = 'payment') => {
    if (!payment || !user) return
    setBusy(feedbackKey, true); setError(feedbackKey, '')
    try {
      setPayment(await api.refundPayment(payment.id, user.token))
      for (let attempt = 0; attempt < 5; attempt += 1) {
        await new Promise((resolve) => setTimeout(resolve, attempt ? 900 : 300))
        const current = await refreshOrder(true)
        if (current?.status === 'REFUNDED') break
      }
      await loadOrderHistory()
    } catch (error) {
      setError(feedbackKey, error.message)
    } finally {
      setBusy(feedbackKey, false)
    }
  }

  const runConfirmedAction = async () => {
    if (!confirmation?.onConfirm) return
    await confirmation.onConfirm()
    setConfirmation(null)
  }

  const confirmCancelOrder = () => {
    if (!order) return
    setConfirmation({
      title: 'Cancel this order?',
      message: `This will cancel order ${String(order.id).slice(0, 8)} and release reserved inventory. The pending payment will be marked CANCELLED.`,
      confirmLabel: 'Cancel order',
      tone: 'danger',
      busyKey: 'order',
      onConfirm: cancelOrder,
    })
  }

  const confirmPay = (paymentMethod) => {
    if (!order) return
    setConfirmation({
      title: 'Pay this order?',
      message: `You are about to pay $${Number(order.totalAmount).toFixed(2)} with ${paymentMethod}. The order will become PAID after payment succeeds.`,
      confirmLabel: 'Pay order',
      tone: 'primary',
      busyKey: 'payment',
      onConfirm: () => pay(paymentMethod),
    })
  }

  const confirmRefund = (feedbackKey = 'payment') => {
    if (!payment) return
    setConfirmation({
      title: 'Refund this payment?',
      message: `This will refund payment #${payment.id}. The order will become REFUNDED and inventory will be restored after the refund event is processed.`,
      confirmLabel: 'Refund payment',
      tone: 'danger',
      busyKey: feedbackKey,
      onConfirm: () => refundCurrentPayment(feedbackKey),
    })
  }

  const createItem = async (body) => {
    setBusy('demo', true); setError('demo', '')
    try {
      await api.createItem(body)
      await loadItems()
    } catch (error) {
      setError('demo', error.message)
    } finally {
      setBusy('demo', false)
    }
  }

  const updateInventory = async (itemId, inventory) => {
    setBusy('demo', true); setError('demo', '')
    try {
      await api.updateInventory(itemId, inventory)
      await loadItems()
    } catch (error) {
      setError('demo', error.message)
    } finally {
      setBusy('demo', false)
    }
  }

  const updateItem = async (itemId, body) => {
    setBusy('demo', true); setError('demo', '')
    try {
      await api.updateItem(itemId, body)
      await loadItems()
    } catch (error) {
      setError('demo', error.message)
    } finally {
      setBusy('demo', false)
    }
  }

  const selectHistoryOrder = (entry) => {
    setOrder(entry.order)
    setPayment(normalizePaymentForOrder(entry.order, entry.payment))
    if (user) localStorage.setItem(currentOrderKey(user.accountId), String(entry.order.id))
    const item = items.find((candidate) => candidate.id === entry.order.itemId)
    if (item) setSelectedItem(item)
    setActivePage('orders')
  }

  const sendChat = async (message) => {
    const context = [
      selectedItem ? `Selected item: ${selectedItem.name}, price ${selectedItem.unitPrice}, inventory ${selectedItem.inventory}` : '',
      order ? `Current order: ${order.id}, status ${order.status}, item ${order.itemName}, quantity ${order.quantity}, total ${order.totalAmount}` : '',
      payment ? `Current payment: ${payment.id}, status ${payment.status}, method ${payment.paymentMethod}` : '',
    ].filter(Boolean).join('\n')
    const messageForApi = context ? `${message}\n\nCurrent shopping context:\n${context}` : message

    setMessages((current) => [...current, { role: 'user', text: message }])
    setBusy('chat', true); setError('chat', '')
    try {
      const response = await api.chat(messageForApi)
      setMessages((current) => [...current, { role: 'assistant', text: response.reply }])
      setAiStatus('UP')
    } catch (error) {
      setError('chat', error.message)
      setAiStatus('Unavailable')
    } finally {
      setBusy('chat', false)
    }
  }

  return (
    <div className="app-shell">
      <Header
        user={user}
        profile={profile}
        search={search}
        onSearch={setSearch}
        onLogout={logout}
        onAccountClick={() => setAuthModalOpen(true)}
        onProfileSave={updateProfile}
        accountBusy={loading.profile}
        accountError={errors.profile}
      />
      <div className="app-layout">
        <SideNav activePage={activePage} onPageChange={setActivePage} onAdminOpen={() => setAdminToolsOpen(true)} />
        <main className="content-area">
          {activePage === 'browse' && (
            <section className="content-block welcome-block" id="home">
              <span className="hero-kicker">CHUWA SHOP</span>
              <h1>Hey, {profile?.name || user?.name || 'shopper'}.</h1>
              <p>What do you want to shop today?</p>
              <div className="welcome-actions">
                <button className="button primary" onClick={() => setActivePage('browse')} type="button">Browse</button>
                <button className="button secondary" onClick={() => setActivePage('orders')} type="button">Review orders</button>
              </div>
            </section>
          )}

          {activePage === 'browse' && (
            <section className="content-block page-block">
              <ProductList items={filteredItems} selectedItem={selectedItem} onSelect={selectItem} onInspect={setProductDetail} loading={loading.catalog} error={errors.catalog} onRetry={loadItems} search={search} />
            </section>
          )}

          {activePage === 'orders' && (
            <section className="content-block page-block orders-page">
              <div className="section-title">
                <div>
                  <span className="eyebrow">REVIEW ORDERS</span>
                  <h1>Orders and payment</h1>
                  <p>Update or cancel a created order, submit payment, and review your account history.</p>
                </div>
                <button className="button secondary" onClick={() => setActivePage('browse')} type="button">Back to browse</button>
              </div>
              <div className="two-column">
                <OrderPanel order={order} onCancel={confirmCancelOrder} onUpdateQuantity={updateOrderQuantity} busy={loading.order} error={errors.order} />
                <PaymentPanel order={order} payment={payment} profile={profile} onPay={confirmPay} onRefund={() => confirmRefund('payment')} busy={loading.payment} error={errors.payment} />
              </div>
              <OrderHistoryPanel user={user} orders={orderHistory} busy={loading.history} error={errors.history} onRefresh={loadOrderHistory} onSelect={selectHistoryOrder} />
            </section>
          )}
        </main>
      </div>
      {checkoutOpen && (
        <div className="checkout-dock" role="dialog" aria-modal="false" aria-label="Checkout">
          <CheckoutPanel item={selectedItem} quantity={quantity} setQuantity={setQuantity} user={user} order={order} onCreate={createOrder} onSignIn={() => setAuthModalOpen(true)} onClose={() => setCheckoutOpen(false)} busy={loading.checkout} error={errors.checkout} />
        </div>
      )}
      <AssistantChat onSend={sendChat} messages={messages} busy={loading.chat} error={errors.chat} />
      <AuthModal open={authModalOpen} user={user} onClose={() => setAuthModalOpen(false)} onLogin={login} onRegister={register} onLogout={logout} busy={loading.auth} error={errors.auth} />
      <DemoTools open={adminToolsOpen} onClose={() => setAdminToolsOpen(false)} items={items} payment={payment} onCreateItem={createItem} onUpdateItem={updateItem} onUpdateInventory={updateInventory} onLookupPayment={lookupPaymentById} onUpdatePayment={updateCurrentPayment} onRefundPayment={() => confirmRefund('demo')} busy={loading.demo} error={errors.demo} />
      <ProductModal item={productDetail} onClose={() => setProductDetail(null)} onSelect={selectItem} />
      <ConfirmModal
        open={Boolean(confirmation)}
        title={confirmation?.title}
        message={confirmation?.message}
        confirmLabel={confirmation?.confirmLabel}
        tone={confirmation?.tone}
        busy={Boolean(confirmation?.busyKey && loading[confirmation.busyKey])}
        onConfirm={runConfirmedAction}
        onCancel={() => setConfirmation(null)}
      />
      <footer><a className="brand footer-brand" href="#home"><span className="brand-mark">C</span><span>Chuwa <strong>Shop</strong></span></a><p>Microservices ecommerce demo · React + Vite</p><a href="#home">Back to top ↑</a></footer>
    </div>
  )
}
