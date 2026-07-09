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

const orderIdsKey = (accountId) => `chuwa.orders.${accountId}`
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

function readOrderIds(accountId) {
  try {
    const parsed = JSON.parse(localStorage.getItem(orderIdsKey(accountId)) || '[]')
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function rememberOrder(accountId, orderId) {
  if (!accountId || !orderId) return
  const next = [String(orderId), ...readOrderIds(accountId).filter((id) => id !== String(orderId))].slice(0, 12)
  localStorage.setItem(orderIdsKey(accountId), JSON.stringify(next))
  localStorage.setItem(currentOrderKey(accountId), String(orderId))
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
  const [aiStatus, setAiStatus] = useState('Checking…')
  const [messages, setMessages] = useState(initialMessages)
  const [authModalOpen, setAuthModalOpen] = useState(false)
  const [adminToolsOpen, setAdminToolsOpen] = useState(false)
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
    const ids = readOrderIds(user.accountId)
    if (!ids.length) {
      setOrderHistory([])
      return
    }

    setBusy('history', true); setError('history', '')
    try {
      const entries = await Promise.all(ids.map(async (id) => {
        const currentOrder = await api.getOrder(id, user.token)
        let currentPayment = null
        try {
          currentPayment = await api.getPaymentByOrder(id, user.token)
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
          setPayment(await api.getPaymentByOrder(savedOrderId, user.token))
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
    setError('checkout', '')
    document.getElementById('checkout')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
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
      document.getElementById('order')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    } catch (error) {
      setError('checkout', error.message)
    } finally {
      setBusy('checkout', false)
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

  const syncPaymentByOrder = async (orderId, attempts = 1) => {
    if (!user) return null
    for (let attempt = 0; attempt < attempts; attempt += 1) {
      if (attempt > 0) await new Promise((resolve) => setTimeout(resolve, 500))
      try {
        const currentPayment = await api.getPaymentByOrder(orderId, user.token)
        setPayment(currentPayment)
        return currentPayment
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
      await syncPaymentByOrder(cancelled.id, 4)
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

  const refundCurrentPayment = async () => {
    if (!payment || !user) return
    setBusy('demo', true); setError('demo', '')
    try {
      setPayment(await api.refundPayment(payment.id, user.token))
      for (let attempt = 0; attempt < 5; attempt += 1) {
        await new Promise((resolve) => setTimeout(resolve, attempt ? 900 : 300))
        const current = await refreshOrder(true)
        if (current?.status === 'REFUNDED') break
      }
      await loadOrderHistory()
    } catch (error) {
      setError('demo', error.message)
    } finally {
      setBusy('demo', false)
    }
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

  const selectHistoryOrder = (entry) => {
    setOrder(entry.order)
    setPayment(entry.payment)
    if (user) localStorage.setItem(currentOrderKey(user.accountId), String(entry.order.id))
    const item = items.find((candidate) => candidate.id === entry.order.itemId)
    if (item) setSelectedItem(item)
    document.getElementById('order')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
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
        <SideNav onAdminOpen={() => setAdminToolsOpen(true)} />
        <main className="content-area">
          <section className="content-block welcome-block" id="home">
            <span className="hero-kicker">CHUWA SHOP</span>
            <h1>Hey, {profile?.name || user?.name || 'shopper'}.</h1>
            <p>What do you want to shop today?</p>
            <div className="welcome-actions">
              <a className="button primary" href="#catalog">Browse catalog</a>
              <button className="button secondary" onClick={() => document.getElementById('checkout')?.scrollIntoView({ behavior: 'smooth', block: 'start' })} type="button">Review checkout</button>
            </div>
          </section>

          <section className="content-block">
            <ProductList items={filteredItems} selectedItem={selectedItem} onSelect={selectItem} onInspect={setProductDetail} loading={loading.catalog} error={errors.catalog} onRetry={loadItems} search={search} />
          </section>

          <section className="content-block checkout-layout">
            <CheckoutPanel item={selectedItem} quantity={quantity} setQuantity={setQuantity} user={user} order={order} onCreate={createOrder} onSignIn={() => setAuthModalOpen(true)} busy={loading.checkout} error={errors.checkout} />
          </section>

          <section className="content-block two-column">
            <OrderPanel order={order} onCancel={cancelOrder} busy={loading.order} error={errors.order} />
            <PaymentPanel order={order} payment={payment} profile={profile} onPay={pay} busy={loading.payment} error={errors.payment} />
          </section>

          <section className="content-block">
            <OrderHistoryPanel user={user} orders={orderHistory} busy={loading.history} error={errors.history} onRefresh={loadOrderHistory} onSelect={selectHistoryOrder} />
          </section>
        </main>
      </div>
      <AssistantChat onSend={sendChat} messages={messages} busy={loading.chat} error={errors.chat} />
      <AuthModal open={authModalOpen} user={user} onClose={() => setAuthModalOpen(false)} onLogin={login} onRegister={register} onLogout={logout} busy={loading.auth} error={errors.auth} />
      <DemoTools open={adminToolsOpen} onClose={() => setAdminToolsOpen(false)} items={items} payment={payment} onCreateItem={createItem} onUpdateInventory={updateInventory} onLookupPayment={lookupPaymentById} onUpdatePayment={updateCurrentPayment} onRefundPayment={refundCurrentPayment} busy={loading.demo} error={errors.demo} />
      <ProductModal item={productDetail} onClose={() => setProductDetail(null)} onSelect={selectItem} />
      <footer><a className="brand footer-brand" href="#home"><span className="brand-mark">C</span><span>Chuwa <strong>Shop</strong></span></a><p>Microservices ecommerce demo · React + Vite</p><a href="#home">Back to top ↑</a></footer>
    </div>
  )
}
