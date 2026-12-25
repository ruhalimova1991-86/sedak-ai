import './App.css';
import { useState, useEffect, useRef } from 'react';
import {
  Plus, Send, Sparkles, PanelLeftClose, Menu, Sun, Moon,
  MessageSquare, Clock, Star, Archive, Code2, GraduationCap,
  Wand2, Palette, Zap, Brain, LayoutGrid, Headphones,
  Paperclip, Bot, Calculator, BotMessageSquare, MoreHorizontal,
  Settings, ChevronDown, X, UserCheck, Trash2, Globe, Check, Copy
} from 'lucide-react';

const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
const CHAT_ENDPOINT = `${API_BASE}/api/chat`;

const SEDAK_ICON_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <defs>
    <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#f59e0b"/>
      <stop offset="52%" stop-color="#ec4899"/>
      <stop offset="100%" stop-color="#7c3aed"/>
    </linearGradient>
  </defs>
  <rect width="64" height="64" rx="18" fill="url(#g)"/>
  <path d="M32 11l5.2 15.8L53 32l-15.8 5.2L32 53l-5.2-15.8L11 32l15.8-5.2L32 11z" fill="#fff"/>
</svg>
`.trim();

function useSedakFavicon() {
  useEffect(() => {
    document.title = 'Sedak AI';
    const href = `data:image/svg+xml,${encodeURIComponent(SEDAK_ICON_SVG)}`;
    let link = document.querySelector('link[rel="icon"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.type = 'image/svg+xml';
    link.href = href;
  }, []);
}

const features = [
  { title: 'Tez javob', sub: 'Sekundlarda javob', icon: Zap, tone: 'violet' },
  { title: 'Yuqori sifat', sub: 'Aniq va to‘g‘ri javob', icon: Brain, tone: 'cyan' },
  { title: 'Ko‘p imkoniyat', sub: 'Barcha vazifalar uchun', icon: LayoutGrid, tone: 'purple' },
  { title: '24/7', sub: 'Har doim siz bilan', icon: Headphones, tone: 'gold' },
];

const quickStarts = [
  { title: 'Kod yozish', sub: 'Dasturlash bo‘yicha yordam', prompt: 'JavaScriptda menga oddiy kalkulyator yaratib ber.', icon: Code2, tone: 'cyan' },
  { title: 'O‘rganish', sub: 'Yangi bilim oling', prompt: 'Sun’iy intellekt qanday ishlashini sodda tushuntir.', icon: GraduationCap, tone: 'gold' },
  { title: 'G‘oyalar', sub: 'Ijodiy g‘oyalar', prompt: 'Yangi foydali loyiha uchun 5 ta g‘oya ber.', icon: Wand2, tone: 'pink' },
  { title: 'Dizayn', sub: 'Chiroyli dizayn yarating', prompt: 'Veb-sayt uchun zamonaviy rang palitrasi va tipografiya tavsiya qil.', icon: Palette, tone: 'magenta' },
];

const sampleChips = [
  { label: 'Kod yozish', prompt: 'JavaScriptda menga oddiy kalkulyator yaratib ber.', icon: Code2 },
  { label: 'Matematika', prompt: 'Kvadrat tenglamani yechish formulasini misol bilan tushuntir.', icon: Calculator },
  { label: 'Dizayn g‘oyasi', prompt: 'AI ilova uchun premium UI/UX g‘oyalar ber.', icon: Palette },
  { label: 'Telegram bot', prompt: 'Node.js da oddiy Telegram bot tuzilishini ko‘rsat.', icon: BotMessageSquare },
  { label: 'Boshqa...', prompt: 'Menga professional loyiha taqdimoti yozishga yordam ber.', icon: MoreHorizontal },
];

function getInitials(name) {
  const clean = (name || '').trim();
  if (!clean) return 'U';
  const parts = clean.split(/\s+/);
  return parts.length > 1
    ? (parts[0][0] + parts[1][0]).toUpperCase()
    : clean[0].toUpperCase();
}

function makeUserKey(name) {
  return encodeURIComponent((name || 'guest').trim().toLowerCase() || 'guest');
}

function createChat(title = 'Yangi suhbat') {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title,
    createdAt: Date.now(),
    favorite: false,
    archived: false,
    messages: []
  };
}

function loadUserChats(userName) {
  if (!userName.trim()) return [createChat()];
  try {
    const raw = localStorage.getItem(`sedak-chats-${makeUserKey(userName)}`);
    const parsed = raw ? JSON.parse(raw) : null;
    if (Array.isArray(parsed) && parsed.length) return parsed;
  } catch {
    // ignore storage errors
  }
  return [createChat()];
}

function MessageBody({ content }) {
  const [copied, setCopied] = useState(false);
  const parts = String(content || '').split(/(```[\s\S]*?```)/g);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(String(content || ''));
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      // ignore clipboard errors
    }
  }

  return (
    <div className="message-text">
      {parts.map((part, idx) => {
        if (part.startsWith('```') && part.endsWith('```')) {
          const inner = part.slice(3, -3).replace(/^[a-zA-Z0-9_-]+\n/, '');
          return (
            <pre className="code-block" key={idx}>
              <code>{inner}</code>
            </pre>
          );
        }
        return <span key={idx}>{part}</span>;
      })}

      <button
        type="button"
        className="copy-msg-btn"
        onClick={handleCopy}
        title="Nusxalash"
      >
        {copied ? <Check size={13} /> : <Copy size={13} />}
        <span>{copied ? 'Nusxalandi' : 'Nusxa'}</span>
      </button>
    </div>
  );
}

async function readTextPreview(file) {
  const isText =
    file.type.startsWith('text/') ||
    /\.(txt|md|js|jsx|ts|tsx|json|css|html|py|csv)$/i.test(file.name);

  if (!isText || file.size > 120_000) {
    return { name: file.name, content: '' };
  }

  const text = await file.text();
  return { name: file.name, content: text.slice(0, 6000) };
}

export default function App() {
  useSedakFavicon();

  const [userName, setUserName] = useState(
    () => localStorage.getItem('sedak-user-name') || ''
  );
  const [nameDraft, setNameDraft] = useState(
    () => localStorage.getItem('sedak-user-name') || ''
  );
  const [profileModalOpen, setProfileModalOpen] = useState(
    () => !localStorage.getItem('sedak-user-name')
  );

  const [chats, setChats] = useState(() => loadUserChats(localStorage.getItem('sedak-user-name') || ''));
  const [activeChatId, setActiveChatId] = useState(() => chats[0]?.id || '');
  const [input, setInput] = useState('');
  const [attachments, setAttachments] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(() => window.innerWidth > 860);
  const [activeNav, setActiveNav] = useState('new');
  const [model, setModel] = useState('Gemini 3.5 Flash Lite');
  const [lang, setLang] = useState(() => localStorage.getItem('sedak-lang') || 'uz');
  const [theme, setTheme] = useState(() => localStorage.getItem('sedak-theme') || 'dark');

  const bottomRef = useRef(null);
  const textareaRef = useRef(null);
  const fileInputRef = useRef(null);

  const displayName = userName.trim() || 'Mehmon';
  const initials = getInitials(displayName);
  const activeChat = chats.find(c => c.id === activeChatId) || chats[0];
  const messages = activeChat?.messages || [];

  useEffect(() => {
    localStorage.setItem('sedak-theme', theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('sedak-lang', lang);
  }, [lang]);

  useEffect(() => {
    if (!userName.trim()) return;
    try {
      localStorage.setItem(`sedak-chats-${makeUserKey(userName)}`, JSON.stringify(chats));
    } catch {
      // ignore storage quota errors
    }
  }, [chats, userName]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, busy, activeChatId]);

  function saveUserName(e) {
    e.preventDefault();
    const cleaned = nameDraft.trim();
    if (!cleaned) return;

    const loaded = loadUserChats(cleaned);
    setUserName(cleaned);
    localStorage.setItem('sedak-user-name', cleaned);
    setChats(loaded);
    setActiveChatId(loaded[0]?.id || '');
    setError('');
    setProfileModalOpen(false);
  }

  function ensureActiveChat() {
    if (activeChat) return activeChat;
    const fresh = createChat();
    setChats([fresh]);
    setActiveChatId(fresh.id);
    return fresh;
  }

  async function sendMessage(text = input) {
    const value = text.trim();
    if ((!value && !attachments.length) || busy) return;

    const currentChat = ensureActiveChat();
    const filesBlock = attachments.length
      ? '\n' + attachments.map(f => (
          f.content
            ? `[Fayl: ${f.name}]\n\`\`\`\n${f.content}\n\`\`\``
            : `[Fayl: ${f.name}]`
        )).join('\n')
      : '';

    const composed = `${value || 'Biriktirilgan fayllarni tahlil qil:'}${filesBlock}`;

    const userMsg = { role: 'user', content: composed, ts: Date.now() };
    const nextMessages = [...currentChat.messages, userMsg];
    const nextTitle = currentChat.messages.length === 0
      ? (value || attachments[0]?.name || 'Yangi suhbat').slice(0, 36)
      : currentChat.title;

    setChats(prev => prev.map(c => (
      c.id === currentChat.id
        ? { ...c, title: nextTitle, archived: false, messages: nextMessages }
        : c
    )));
    setInput('');
    setAttachments([]);
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
    setBusy(true);
    setError('');

    try {
      const response = await fetch(CHAT_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextMessages.map(({ role, content }) => ({ role, content })),
          model,
          lang,
          userName: displayName
        })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'So‘rov bajarilmadi.');
      if (!data.reply) throw new Error('AI javobi kelmadi. Qayta urinib ko‘ring.');

      const assistantMsg = { role: 'assistant', content: data.reply, ts: Date.now() };
      setChats(prev => prev.map(c => (
        c.id === currentChat.id
          ? { ...c, messages: [...nextMessages, assistantMsg] }
          : c
      )));
    } catch (err) {
      setError(err.message || 'Server bilan aloqa uzildi.');
    } finally {
      setBusy(false);
      textareaRef.current?.focus();
    }
  }

  function newChat() {
    if (busy) return;
    const fresh = createChat();
    setChats(prev => [fresh, ...prev]);
    setActiveChatId(fresh.id);
    setActiveNav('new');
    setError('');
    setInput('');
    setAttachments([]);
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
    textareaRef.current?.focus();
  }

  function toggleFavoriteActive() {
    if (!activeChat) return;
    setChats(prev => prev.map(c => (
      c.id === activeChat.id ? { ...c, favorite: !c.favorite } : c
    )));
  }

  function archiveActiveChat() {
    if (!activeChat) return;
    setChats(prev => prev.map(c => (
      c.id === activeChat.id ? { ...c, archived: !c.archived } : c
    )));
  }

  function clearUserHistory() {
    const fresh = createChat();
    setChats([fresh]);
    setActiveChatId(fresh.id);
    setError('');
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }

  async function handleAttach(e) {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const parsed = await Promise.all(files.map(readTextPreview));
    setAttachments(prev => [...prev, ...parsed]);
    e.target.value = '';
    textareaRef.current?.focus();
  }

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const visibleChats = chats.filter(c => {
    if (activeNav === 'fav') return c.favorite && !c.archived;
    if (activeNav === 'arch') return c.archived;
    if (activeNav === 'today') return !c.archived && c.createdAt >= startOfToday.getTime();
    return !c.archived;
  });

  return (
    <div className={`app-shell ${theme}`}>
      {profileModalOpen && (
        <div className="modal-backdrop">
          <form className="profile-modal" onSubmit={saveUserName}>
            <div className="modal-icon">
              <UserCheck size={24} />
            </div>
            <h2>Sedak AI profili</h2>
            <p>Ismingizni kiriting — sahifada faqat sizning ismingiz va chatlaringiz ko‘rinadi.</p>
            <input
              type="text"
              value={nameDraft}
              onChange={e => setNameDraft(e.target.value)}
              placeholder="Masalan: Aziza, Sardor, Alex..."
              maxLength={40}
              autoFocus
            />

            <div className="modal-lang-row">
              <Globe size={16} />
              <span>Javob tili:</span>
              {['uz', 'en', 'ru'].map(code => (
                <button
                  key={code}
                  type="button"
                  className={`lang-pill ${lang === code ? 'active' : ''}`}
                  onClick={() => setLang(code)}
                >
                  {code.toUpperCase()}
                </button>
              ))}
            </div>

            <div className="modal-actions">
              {userName && (
                <button
                  type="button"
                  className="modal-cancel"
                  onClick={() => setProfileModalOpen(false)}
                >
                  Bekor qilish
                </button>
              )}
              {userName && (
                <button
                  type="button"
                  className="modal-danger"
                  onClick={clearUserHistory}
                  title="Tarixni tozalash"
                >
                  <Trash2 size={16} />
                </button>
              )}
              <button type="submit" className="modal-save" disabled={!nameDraft.trim()}>
                <Check size={16} />
                Saqlash
              </button>
            </div>
          </form>
        </div>
      )}

      {sidebarOpen && (
        <>
          <div className="sidebar-backdrop" onClick={() => setSidebarOpen(false)} />
          <aside className="sidebar">
            <div className="brand">
              <div className="brand-mark">
                <Sparkles size={20} />
              </div>
              <div className="brand-meta">
                <div className="brand-row">
                  <span>Sedak <b>AI</b></span>
                  <span className="premium-badge">PREMIUM</span>
                </div>
                <small>PRO v0.1.0</small>
              </div>
              <button className="mobile-close" onClick={() => setSidebarOpen(false)} aria-label="Menyuni yopish">
                <X size={18} />
              </button>
            </div>

            <button className="new-chat" onClick={newChat} disabled={busy}>
              <Plus size={18} />
              Yangi chat
            </button>

            <div className="sidebar-section">
              <p className="sidebar-heading">SUHBATLAR</p>
              <button className={`sidebar-item ${activeNav === 'new' ? 'active' : ''}`} onClick={() => setActiveNav('new')}>
                <MessageSquare size={17} />
                <span>Yangi suhbat</span>
                <span className="online-pill">● Online</span>
              </button>
              <button className={`sidebar-item ${activeNav === 'today' ? 'active' : ''}`} onClick={() => setActiveNav('today')}>
                <Clock size={17} />
                <span>Bugungi suhbatlar</span>
              </button>
              <button className={`sidebar-item ${activeNav === 'fav' ? 'active' : ''}`} onClick={() => setActiveNav('fav')}>
                <Star size={17} />
                <span>Sevimlilar</span>
              </button>
              <button className={`sidebar-item ${activeNav === 'arch' ? 'active' : ''}`} onClick={() => setActiveNav('arch')}>
                <Archive size={17} />
                <span>Arxiv</span>
              </button>

              {visibleChats.some(c => c.messages.length > 0) && (
                <div className="chat-history-list">
                  {visibleChats
                    .filter(c => c.messages.length > 0)
                    .slice(0, 6)
                    .map(c => (
                      <button
                        key={c.id}
                        type="button"
                        className={`chat-history-item ${c.id === activeChat?.id ? 'active' : ''}`}
                        onClick={() => setActiveChatId(c.id)}
                      >
                        <MessageSquare size={14} />
                        <span>{c.title}</span>
                      </button>
                    ))}
                </div>
              )}
            </div>

            <div className="sidebar-section">
              <p className="sidebar-heading">QUICK START</p>
              {quickStarts.map(item => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.title}
                    className={`quick-card tone-${item.tone}`}
                    onClick={() => sendMessage(item.prompt)}
                    disabled={busy}
                  >
                    <span className="quick-icon"><Icon size={17} /></span>
                    <span className="quick-copy">
                      <strong>{item.title}</strong>
                      <small>{item.sub}</small>
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="sidebar-bottom">
              <div className="profile-row">
                <div className="avatar">{initials}<i className="presence-dot" /></div>
                <div className="profile-info">
                  <strong>{displayName}</strong>
                  <span>♛ Premium foydalanuvchi</span>
                </div>
                <button
                  type="button"
                  className="gear-btn"
                  aria-label="Ismni o‘zgartirish"
                  onClick={() => {
                    setNameDraft(userName);
                    setProfileModalOpen(true);
                  }}
                >
                  <Settings size={17} />
                </button>
              </div>
              <div className="status-line">
                <span className="status-dot" />
                <span>Sedak AI onlayn</span>
              </div>
            </div>
          </aside>
        </>
      )}

      <main className="main">
        <header className="topbar">
          <button className="icon-button" onClick={() => setSidebarOpen(!sidebarOpen)} aria-label="Menyu">
            {sidebarOpen ? <PanelLeftClose size={19} /> : <Menu size={19} />}
          </button>

          <label className="model-select">
            <Sparkles size={15} className="model-spark" />
            <select value={model} onChange={e => setModel(e.target.value)}>
              <option value="Gemini 3.5 Flash Lite">Gemini 3.5 Flash Lite</option>
              <option value="Gemini 3.5 Pro">Gemini 3.5 Pro</option>
              <option value="Sedak Reasoning">Sedak Reasoning</option>
            </select>
            <ChevronDown size={15} />
          </label>

          <div className="top-spacer" />

          <button
            type="button"
            className={`icon-button star-toggle ${activeChat?.favorite ? 'is-fav' : ''}`}
            aria-label="Sevimliga qo‘shish"
            onClick={toggleFavoriteActive}
          >
            <Star size={18} />
          </button>

          <div className="theme-seg">
            <button className={theme === 'dark' ? 'active' : ''} onClick={() => setTheme('dark')} aria-label="Tungi rejim">
              <Moon size={16} />
            </button>
            <button className={theme === 'light' ? 'active' : ''} onClick={() => setTheme('light')} aria-label="Kunduzgi rejim">
              <Sun size={16} />
            </button>
          </div>

          <button
            type="button"
            className="icon-button"
            aria-label="Arxivlash"
            onClick={archiveActiveChat}
            title={activeChat?.archived ? 'Arxivdan chiqarish' : 'Arxivlash'}
          >
            <Archive size={17} />
          </button>

          <button
            type="button"
            className="icon-button"
            aria-label="Profil"
            onClick={() => {
              setNameDraft(userName);
              setProfileModalOpen(true);
            }}
          >
            <LayoutGrid size={17} />
          </button>
        </header>

        <section className={`conversation ${messages.length ? 'has-messages' : ''}`}>
          {messages.length === 0 ? (
            <div className="welcome">
              <div className="hero-orb-wrap">
                <div className="orbit-ring" />
                <div className="hero-orb">
                  <Sparkles size={38} />
                </div>
              </div>

              <h1 className="hero-title">
                Salom, <span>{displayName}!</span>
              </h1>
              <p className="hero-subtitle">
                Sedak AI — sizning aqlli yordamchingiz 🚀
              </p>

              <div className="feature-row">
                {features.map(item => {
                  const Icon = item.icon;
                  return (
                    <div className={`feature-card tone-${item.tone}`} key={item.title}>
                      <span className="feature-icon"><Icon size={22} /></span>
                      <strong>{item.title}</strong>
                      <span>{item.sub}</span>
                    </div>
                  );
                })}
              </div>

              <div className="suggestions-box">
                <div className="suggestions-head">
                  <Sparkles size={15} />
                  <span>Tez boshlash uchun namunaviy savollar:</span>
                </div>
                <div className="chip-row">
                  {sampleChips.map(chip => {
                    const Icon = chip.icon;
                    return (
                      <button
                        key={chip.label}
                        className="chip-btn"
                        onClick={() => sendMessage(chip.prompt)}
                        disabled={busy}
                      >
                        <Icon size={15} />
                        <span>{chip.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="message-list">
              {messages.map((m, i) => (
                <div className={`message ${m.role}`} key={m.ts || i}>
                  <div className="message-avatar">
                    {m.role === 'assistant' ? <Bot size={18} /> : initials}
                  </div>
                  <div className="message-content">
                    <div className="message-role">{m.role === 'assistant' ? 'Sedak AI' : displayName}</div>
                    <MessageBody content={m.content} />
                  </div>
                </div>
              ))}

              {busy && (
                <div className="message assistant">
                  <div className="message-avatar"><Bot size={18} /></div>
                  <div className="message-content">
                    <div className="message-role">Sedak AI</div>
                    <div className="typing"><i /><i /><i /></div>
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>
          )}
        </section>

        <div className="composer-wrap">
          {error && <div className="error">{error}</div>}

          {attachments.length > 0 && (
            <div className="attachments-bar">
              {attachments.map((file, i) => (
                <span className="attachment-chip" key={`${file.name}-${i}`}>
                  {file.name}
                  <button
                    type="button"
                    aria-label="Faylni o‘chirish"
                    onClick={() => setAttachments(prev => prev.filter((_, idx) => idx !== i))}
                  >
                    <X size={13} />
                  </button>
                </span>
              ))}
            </div>
          )}

          <form className="composer" onSubmit={e => { e.preventDefault(); sendMessage(); }}>
            <input ref={fileInputRef} type="file" multiple hidden onChange={handleAttach} />
            <button type="button" className="attach-btn" onClick={() => fileInputRef.current?.click()} aria-label="Fayl biriktirish">
              <Paperclip size={19} />
            </button>

            <textarea
              ref={textareaRef}
              value={input}
              onChange={e => {
                setInput(e.target.value);
                e.target.style.height = 'auto';
                e.target.style.height = `${Math.min(e.target.scrollHeight, 160)}px`;
              }}
              onKeyDown={handleKeyDown}
              placeholder="Savolingizni yozing..."
              rows={1}
              disabled={busy}
            />

            <button className="send-button" type="submit" disabled={(!input.trim() && !attachments.length) || busy} aria-label="Yuborish">
              <Send size={18} />
            </button>
          </form>
        </div>
      </main>
    </div>
  );
} 