import { useEffect, useRef, useState } from 'react'

const prompts = ['What products are available?', 'Recommend a product for gaming', 'How do I checkout and pay?', 'How does inventory work?']

export default function AssistantChat({ onSend, messages, busy, error }) {
  const [message, setMessage] = useState('')
  const [open, setOpen] = useState(false)
  const endRef = useRef(null)
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, busy])

  const submit = (text) => {
    const clean = text.trim()
    if (!clean || busy) return
    onSend(clean)
    setMessage('')
  }
  return (
    <div className={`assistant-widget ${open ? 'open' : ''}`} id="assistant">
      {open && (
        <section className="assistant">
          <div className="assistant-header">
            <div className="bot-avatar">✦</div>
            <div><h2>Ask AI assistant</h2><span><i /> Catalog-aware help</span></div>
            <button className="assistant-close" onClick={() => setOpen(false)} aria-label="Minimize assistant">—</button>
          </div>
          <div className="quick-prompts">{prompts.map((prompt) => <button key={prompt} onClick={() => submit(prompt)} disabled={busy}>{prompt}</button>)}</div>
          <div className="chat-window" aria-live="polite">
            {messages.map((entry, index) => <div className={`chat-message ${entry.role}`} key={`${entry.role}-${index}`}><span>{entry.role === 'assistant' ? '✦' : 'You'}</span><p>{entry.text}</p></div>)}
            {busy && <div className="chat-message assistant"><span>✦</span><p className="typing"><i /><i /><i /></p></div>}
            {error && <p className="chat-error">{error}</p>}
            <div ref={endRef} />
          </div>
          <form className="chat-form" onSubmit={(e) => { e.preventDefault(); submit(message) }}><input value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Ask about products, checkout, or inventory…" /><button disabled={busy || !message.trim()}>Send</button></form>
        </section>
      )}
      <button className="assistant-launcher" onClick={() => setOpen((value) => !value)} type="button">
        <span>✦</span>
        {open ? 'Close assistant' : 'Ask AI assistant'}
      </button>
    </div>
  )
}
