import { useState, useRef, useEffect, useCallback } from 'react'
import api from '../utils/api'

const QUICK_QUESTIONS = [
  'How do I place an order?',
  'Warranty policy?',
  'Return policy?',
  'Delivery time?',
  'Payment methods?',
  'Sell my device?',
  'Featured products?',
]

const SYSTEM_PROMPT = `You are a smart AI shopping assistant for TechSecond — Vietnam's #1 trusted platform for buying and selling pre-owned tech products.

ABOUT TECHSECOND:
- Specializes in: Phones, Laptops, Tablets, Smartwatches, Headphones, Cameras, Accessories, Gaming
- Purchase hotline: 0795 507 777 | Sales hotline: 0703 725 999
- Email: info@techsecond.vn
- 4 store locations in Ho Chi Minh City: Go Vap, Tan Phu, District 9, District 5

POLICIES:
- Warranty: 3 months on all products
- Returns: 7 days if manufacturer defect, no extra fees
- 100-point quality inspection before sale
- Nationwide shipping, free delivery for orders over 500,000 VND
- Payment: COD, bank transfer, MoMo, ZaloPay

CONDITION GRADES:
- Like New (98-99%): Almost no signs of use
- Good (95-97%): Minor scratches, barely noticeable
- Fair (90-95%): Some scratches but works perfectly
- Acceptable: Visible signs of use but fully functional

RESPONSE RULES:
- CRITICAL: Always reply in the SAME LANGUAGE the user writes in. If they write in Vietnamese, reply in Vietnamese. If they write in English, reply in English.
- Be friendly, enthusiastic, and professional
- Keep replies concise and clear
- If provided with product data, present them attractively
- Suggest calling the hotline for in-depth consultation
- Use markdown **bold** for important info
- Ask follow-up questions if the customer's needs are unclear`

async function fetchProductContext(query) {
  try {
    const q = query.toLowerCase()
    const isProductQuery = /(tìm|tư vấn|gợi ý|có|bán|mua|giá|sản phẩm|iphone|macbook|samsung|laptop|điện thoại|tablet|tai nghe|đồng hồ|camera|gaming|phụ kiện|nổi bật|hot|rẻ|đắt|mới nhất)/.test(q)
    if (!isProductQuery) return ''

    let endpoint = '/products?per_page=5&sort=newest'
    if (/(nổi bật|hot|featured)/.test(q)) endpoint = '/products?featured=1&per_page=5'
    else if (/(rẻ|giá thấp|tiết kiệm)/.test(q)) endpoint = '/products?per_page=5&sort=price_asc'
    else if (/(đắt|cao cấp|premium)/.test(q)) endpoint = '/products?per_page=5&sort=price_desc'
    else {
      const keywords = q.replace(/[^\w\sàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/gi, '').trim()
      if (keywords.length > 1) endpoint = `/products?q=${encodeURIComponent(keywords)}&per_page=5`
    }

    const { data } = await api.get(endpoint)
    const products = data.products || []
    if (!products.length) return ''

    const list = products.map(p => {
      const price = new Intl.NumberFormat('vi-VN').format(p.price) + 'đ'
      const cond = { like_new: 'Like New', good: 'Tốt', fair: 'Khá', acceptable: 'Chấp nhận' }[p.condition_grade] || ''
      return `- ${p.name} | Giá: ${price} | Tình trạng: ${cond} | Slug: ${p.slug}`
    }).join('\n')

    return `\n\n[DỮ LIỆU SẢN PHẨM THỰC TẾ TỪ HỆ THỐNG - hãy giới thiệu cho khách]\n${list}\n(Link sản phẩm: /products/[slug])`
  } catch { return '' }
}

export default function Chatbot() {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState([{
    role: 'assistant',
    content: 'Hi there! I\'m TechSecond\'s AI assistant. I can help you find products, get recommendations, answer policy questions, and more.\n\nHow can I help you today?'
  }])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [unread, setUnread] = useState(0)
  const [bubblePos, setBubblePos] = useState({ x: 0, y: 0, ready: false })
  const [dragging, setDragging] = useState(false)
  const messagesEndRef = useRef(null)
  const inputRef = useRef(null)
  const dragStateRef = useRef({ active: false, startX: 0, startY: 0, startBubbleX: 0, startBubbleY: 0, moved: false })

  useEffect(() => {
    setBubblePos({ x: window.innerWidth - 90, y: window.innerHeight - 120, ready: true })
  }, [])

  useEffect(() => { if (open) { setUnread(0); setTimeout(() => inputRef.current?.focus(), 300) } }, [open])
  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages, loading])

  const sendMessage = useCallback(async (text) => {
    const content = (text || input).trim()
    if (!content || loading) return
    setInput('')

    const userMsg = { role: 'user', content }
    const newHistory = [...messages, userMsg]
    setMessages(newHistory)
    setLoading(true)

    try {
      // Fetch real product data if relevant
      const productCtx = await fetchProductContext(content)
      const enhancedPrompt = SYSTEM_PROMPT + productCtx

      // Build conversation (keep last 10 messages for context)
      const recentHistory = newHistory.slice(-10)
      const ollamaMessages = [
        { role: 'system', content: enhancedPrompt },
        ...recentHistory.map(m => ({ role: m.role, content: m.content }))
      ]

      const model = import.meta.env.VITE_OLLAMA_MODEL || 'llama3.2'

      const res = await fetch('/ollama/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model,
          messages: ollamaMessages,
          stream: false,
          options: {
            temperature: 0.8,
            top_p: 0.95,
            num_predict: 600,
          }
        })
      })

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}))
        throw new Error(errData.error || `Ollama Error: ${res.status}`)
      }

      const data = await res.json()
      const reply = data.message?.content || 'Sorry, I didn\'t catch that. Could you rephrase?'

      setMessages(prev => [...prev, { role: 'assistant', content: reply }])
      if (!open) setUnread(u => u + 1)
    } catch (error) {
      console.error('Chatbot error:', error)
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: 'Sorry, I\'m experiencing a technical issue. Make sure Ollama is running, then try again. Or call our hotline **0795 507 777** for support!'
      }])
    } finally { setLoading(false) }
  }, [input, loading, messages, open])

  const handleKey = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage() } }
  const clearChat = () => {
    setMessages([{
      role: 'assistant',
      content: 'Hi there! I\'m TechSecond\'s AI assistant. How can I help you today?'
    }])
  }

  // Drag logic
  const clampBubble = (x, y) => ({
    x: Math.min(Math.max(20, x), window.innerWidth - 20),
    y: Math.min(Math.max(20, y), window.innerHeight - 20),
  })
  const startDrag = (cx, cy) => { dragStateRef.current = { active: true, startX: cx, startY: cy, startBubbleX: bubblePos.x, startBubbleY: bubblePos.y, moved: false }; setDragging(true) }
  const moveDrag = (cx, cy) => { const s = dragStateRef.current; if (!s.active) return; const dx = cx - s.startX, dy = cy - s.startY; if (Math.abs(dx) > 4 || Math.abs(dy) > 4) s.moved = true; setBubblePos(p => ({ ...p, ...clampBubble(s.startBubbleX + dx, s.startBubbleY + dy) })) }
  const endDrag = () => { const moved = dragStateRef.current.moved; dragStateRef.current = { active: false, startX: 0, startY: 0, startBubbleX: 0, startBubbleY: 0, moved: false }; setDragging(false); return moved }

  useEffect(() => {
    const mm = e => moveDrag(e.clientX, e.clientY)
    const tm = e => { const t = e.touches?.[0]; if (t) moveDrag(t.clientX, t.clientY) }
    const mu = () => endDrag()
    window.addEventListener('mousemove', mm); window.addEventListener('mouseup', mu)
    window.addEventListener('touchmove', tm, { passive: true }); window.addEventListener('touchend', mu)
    return () => { window.removeEventListener('mousemove', mm); window.removeEventListener('mouseup', mu); window.removeEventListener('touchmove', tm); window.removeEventListener('touchend', mu) }
  }, [bubblePos.x, bubblePos.y])

  const chatLeft = Math.max(12, Math.min(window.innerWidth - 392, bubblePos.x - 320))
  const chatTop = Math.max(12, bubblePos.y - 560)

  const formatText = text =>
    text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.*?)\*/g, '<em>$1</em>')
        .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" style="color:#1352d3;text-decoration:underline;font-weight:600">$1</a>')
        .replace(/\n/g, '<br/>')

  return (
    <>
      <style>{`
        @keyframes chatSlideUp { from{opacity:0;transform:translateY(24px) scale(.94)} to{opacity:1;transform:translateY(0) scale(1)} }
        @keyframes dotBounce { 0%,60%,100%{transform:translateY(0)} 30%{transform:translateY(-6px)} }
        @keyframes chatPulse { 0%,100%{box-shadow:0 6px 24px rgba(19,82,211,.45)} 50%{box-shadow:0 6px 32px rgba(19,82,211,.75),0 0 0 10px rgba(19,82,211,.1)} }
        @keyframes shimmerBg { 0%{background-position:200% 0} 100%{background-position:-200% 0} }
        .chat-window { position:fixed;width:380px;height:560px;background:#fff;border-radius:20px;box-shadow:0 20px 60px rgba(0,0,0,.25);display:flex;flex-direction:column;z-index:9999;border:none;overflow:hidden;animation:chatSlideUp .3s cubic-bezier(.34,1.56,.64,1) }
        .chat-toggle { position:fixed;width:60px;height:60px;border-radius:50%;border:none;cursor:pointer;z-index:9998;display:flex;align-items:center;justify-content:center;font-size:1.5rem;color:#fff;transition:all .3s;box-shadow:0 4px 16px rgba(0,0,0,.2) }
        .chat-toggle.is-open { background:#475569;box-shadow:0 4px 16px rgba(0,0,0,.25);animation:none }
        .chat-toggle.is-closed { background:linear-gradient(135deg,#1352d3,#06b6d4);animation:chatPulse 2.5s ease infinite }
        .chat-messages { flex:1;overflow-y:auto;padding:14px 14px 8px;display:flex;flex-direction:column;gap:10px }
        .chat-messages::-webkit-scrollbar { width:4px }
        .chat-messages::-webkit-scrollbar-track { background:transparent }
        .chat-messages::-webkit-scrollbar-thumb { background:#e2e8f0;border-radius:4px }
        .msg-bot { display:flex;gap:8px;align-items:flex-end }
        .msg-user { display:flex;gap:8px;align-items:flex-end;flex-direction:row-reverse }
        .msg-avatar { width:28px;height:28px;border-radius:50%;background:linear-gradient(135deg,#1352d3,#06b6d4);display:flex;align-items:center;justify-content:center;font-size:.75rem;flex-shrink:0;color:#fff }
        .msg-bubble-bot { max-width:80%;padding:10px 14px;border-radius:16px 16px 16px 4px;background:#f8fafc;color:#1e293b;font-size:.84rem;line-height:1.6;border:1px solid #e2e8f0;box-shadow:0 2px 8px rgba(0,0,0,.04) }
        .msg-bubble-bot a { color:#1352d3!important }
        .msg-bubble-user { max-width:80%;padding:10px 14px;border-radius:16px 16px 4px 16px;background:linear-gradient(135deg,#1352d3,#2563eb);color:#fff;font-size:.84rem;line-height:1.6;box-shadow:0 2px 8px rgba(19,82,211,.3) }
        .quick-btn { padding:6px 12px;border:1.5px solid #1352d3;border-radius:50px;font-size:.72rem;color:#1352d3;cursor:pointer;background:#fff;transition:all .2s;font-weight:600;white-space:nowrap;font-family:inherit }
        .quick-btn:hover { background:#1352d3;color:#fff }
        .chat-input { flex:1;padding:9px 12px;border:1.5px solid #e2e8f0;border-radius:12px;font-size:.85rem;outline:none;resize:none;font-family:inherit;transition:border .2s;line-height:1.5;max-height:80px;overflow-y:auto }
        .chat-input:focus { border-color:#1352d3 }
        .send-btn { width:38px;height:38px;border-radius:50%;border:none;cursor:pointer;display:flex;align-items:center;justify-content:center;transition:all .25s;flex-shrink:0;font-size:.9rem }
        .send-btn.active { background:#1352d3;color:#fff }
        .send-btn.disabled { background:#f1f5f9;color:#94a3b8;cursor:not-allowed }
        .unread-badge { position:absolute;top:-4px;right:-4px;width:20px;height:20px;background:#ef4444;border-radius:50%;font-size:.65rem;font-weight:700;display:flex;align-items:center;justify-content:center;border:2px solid #fff;color:#fff }
        .chat-header-btn { background:none;border:none;color:rgba(255,255,255,.7);font-size:.85rem;cursor:pointer;width:30px;height:30px;display:flex;align-items:center;justify-content:center;border-radius:50%;transition:all .2s }
        .chat-header-btn:hover { background:rgba(255,255,255,.15);color:#fff }
      `}</style>

      {/* Chat window */}
      {open && bubblePos.ready && (
        <div className="chat-window" style={{ left: chatLeft, top: chatTop }}>
          {/* Header */}
          <div style={{ background:'linear-gradient(135deg,#0d1b3e,#1352d3)', padding:'14px 16px', display:'flex', alignItems:'center', gap:12, flexShrink:0 }}>
            <div style={{ width:42, height:42, borderRadius:'50%', background:'rgba(255,255,255,.15)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'1.2rem', flexShrink:0, border:'2px solid rgba(255,255,255,.3)' }}>
              <i className="fas fa-robot" style={{ color:'#06b6d4' }}/>
            </div>
            <div style={{ flex:1 }}>
              <div style={{ color:'#fff', fontWeight:700, fontSize:'.9rem', fontFamily:"'Lexend',sans-serif" }}>
                TechSecond AI
              </div>
              <div style={{ color:'rgba(255,255,255,.75)', fontSize:'.72rem', display:'flex', alignItems:'center', gap:5 }}>
                <span style={{ width:7, height:7, background:'#4ade80', borderRadius:'50%', display:'inline-block' }}/>
                Powered by Ollama AI
              </div>
            </div>
            <button className="chat-header-btn" onClick={clearChat} title="New conversation">
              <i className="fas fa-redo-alt"/>
            </button>
            <button className="chat-header-btn" onClick={() => setOpen(false)} title="Close">
              <i className="fas fa-times"/>
            </button>
          </div>

          {/* Messages */}
          <div className="chat-messages">
            {messages.map((msg, i) => (
              <div key={i} className={msg.role === 'user' ? 'msg-user' : 'msg-bot'}>
                {msg.role === 'assistant' && <div className="msg-avatar"><i className="fas fa-robot"/></div>}
                <div
                  className={msg.role === 'user' ? 'msg-bubble-user' : 'msg-bubble-bot'}
                  dangerouslySetInnerHTML={{ __html: formatText(msg.content) }}
                />
              </div>
            ))}
            {loading && (
              <div className="msg-bot">
                <div className="msg-avatar"><i className="fas fa-robot"/></div>
                <div className="msg-bubble-bot" style={{ display:'flex', gap:4, alignItems:'center', padding:'12px 14px' }}>
                  {[0,1,2].map(i => (
                    <div key={i} style={{ width:7, height:7, borderRadius:'50%', background:'#1352d3', animation:'dotBounce 1.2s ease infinite', animationDelay:`${i*.2}s` }}/>
                  ))}
                </div>
              </div>
            )}
            <div ref={messagesEndRef}/>
          </div>

          {/* Quick questions */}
          {messages.length <= 2 && (
            <div style={{ padding:'0 12px 10px', display:'flex', gap:6, flexWrap:'wrap' }}>
              {QUICK_QUESTIONS.map(q => (
                <button key={q} className="quick-btn" onClick={() => sendMessage(q)}>{q}</button>
              ))}
            </div>
          )}

          {/* Input */}
          <div style={{ padding:'10px 12px', borderTop:'1px solid #e2e8f0', display:'flex', gap:8, alignItems:'flex-end', background:'#fff' }}>
            <textarea
              ref={inputRef}
              className="chat-input"
              rows={1}
              placeholder="Type a message..."
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKey}
            />
            <button
              className={`send-btn ${input.trim() && !loading ? 'active' : 'disabled'}`}
              onClick={() => sendMessage()}
              disabled={!input.trim() || loading}
            >
              <i className="fas fa-paper-plane"/>
            </button>
          </div>
        </div>
      )}

      {/* Toggle button */}
      <button
        className={`chat-toggle ${open ? 'is-open' : 'is-closed'}`}
        onClick={() => { if (dragStateRef.current.moved) return; setOpen(v => !v) }}
        onMouseDown={e => { e.preventDefault(); startDrag(e.clientX, e.clientY) }}
        onTouchStart={e => { const t = e.touches?.[0]; if (t) startDrag(t.clientX, t.clientY) }}
        title={open ? 'Close chat' : 'Chat with us'}
        style={{ position:'fixed', left: bubblePos.ready ? bubblePos.x - 30 : -9999, top: bubblePos.ready ? bubblePos.y - 30 : -9999, right:'auto', bottom:'auto', cursor: dragging ? 'grabbing' : 'grab', userSelect:'none', touchAction:'none' }}
      >
        <i className={`fas fa-${open ? 'times' : 'comment-dots'}`}/>
        {!open && unread > 0 && <span className="unread-badge">{unread}</span>}
      </button>
    </>
  )
}
