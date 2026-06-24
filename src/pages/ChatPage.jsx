import { useEffect, useRef, useState } from 'react';
import { sendMessage } from '../services/aiService';

const STORAGE_KEY = 'quranai_groq_key';

const SUGGESTIONS = [
  'What is the meaning of Surah Al-Fatiha?',
  'Explain the concept of Tawakkul in the Quran',
  'What does the Quran say about patience?',
  'Tell me about Ayat Al-Kursi',
  'What are the 5 pillars of Islam mentioned in the Quran?',
];

export default function ChatPage() {
  const [apiKey, setApiKey] = useState(() => localStorage.getItem(STORAGE_KEY) || '');
  const [keyInput, setKeyInput] = useState('');
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showSettings, setShowSettings] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  function saveKey() {
    localStorage.setItem(STORAGE_KEY, keyInput.trim());
    setApiKey(keyInput.trim());
    setShowSettings(false);
    setError('');
  }

  async function send(text) {
    if (!text.trim()) return;
    if (!apiKey) {
      setShowSettings(true);
      return;
    }
    const userMsg = { role: 'user', content: text };
    const updated = [...messages, userMsg];
    setMessages(updated);
    setInput('');
    setLoading(true);
    setError('');
    try {
      const reply = await sendMessage(updated, apiKey);
      setMessages(prev => [...prev, { role: 'assistant', content: reply }]);
    } catch (e) {
      if (e.message === 'NO_KEY') {
        setShowSettings(true);
      } else {
        setError(e.message);
      }
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    send(input);
  }

  return (
    <div className="pt-14 h-screen flex flex-col bg-[#0f1a14]">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-[#2d5a3d]/40 shrink-0">
        <div>
          <h1 className="text-white font-bold">🤖 Quran AI Assistant</h1>
          <p className="text-xs text-gray-500">Powered by Groq (free) — ask anything about Islam & Quran</p>
        </div>
        <button
          onClick={() => setShowSettings(s => !s)}
          className="text-xs border border-[#2d5a3d]/60 text-gray-400 hover:text-white px-3 py-1.5 rounded-lg transition-colors"
        >
          ⚙️ API Key
        </button>
      </div>

      {/* API Key Settings */}
      {showSettings && (
        <div className="shrink-0 bg-[#152018] border-b border-[#2d5a3d]/40 px-4 py-4">
          <p className="text-sm text-gray-300 mb-1 font-medium">Enter your free Groq API key</p>
          <p className="text-xs text-gray-500 mb-3">
            Get a free key at{' '}
            <span className="text-emerald-400">console.groq.com</span>
            {' '}→ API Keys → Create key (free, no credit card)
          </p>
          <div className="flex gap-2">
            <input
              type="password"
              placeholder="gsk_..."
              value={keyInput}
              onChange={e => setKeyInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && saveKey()}
              className="flex-1 bg-[#1a2b1f] border border-[#2d5a3d]/60 text-white text-sm rounded-lg px-3 py-2 outline-none focus:border-emerald-500"
            />
            <button
              onClick={saveKey}
              className="bg-emerald-600 hover:bg-emerald-500 text-white text-sm px-4 py-2 rounded-lg transition-colors"
            >
              Save
            </button>
            {apiKey && (
              <button
                onClick={() => { localStorage.removeItem(STORAGE_KEY); setApiKey(''); setKeyInput(''); }}
                className="bg-red-900/40 hover:bg-red-900/60 text-red-400 text-sm px-3 py-2 rounded-lg transition-colors"
              >
                Clear
              </button>
            )}
          </div>
          {apiKey && <p className="text-xs text-emerald-500 mt-2">✓ API key saved</p>}
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full gap-6 text-center">
            <div className="font-arabic text-4xl text-emerald-300/40">اسألني عن القرآن</div>
            <p className="text-gray-500 text-sm max-w-xs">
              {apiKey
                ? 'Ask me anything about the Quran, Hadith, Tafsir, or Islamic topics'
                : 'Add your free Groq API key above to start chatting'}
            </p>
            {apiKey && (
              <div className="flex flex-wrap gap-2 justify-center max-w-lg">
                {SUGGESTIONS.map(s => (
                  <button
                    key={s}
                    onClick={() => send(s)}
                    className="text-xs bg-[#152018] border border-[#2d5a3d]/50 text-gray-300 hover:text-white hover:border-emerald-500/60 px-3 py-1.5 rounded-full transition-colors"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="max-w-2xl mx-auto space-y-4">
          {messages.map((m, i) => (
            <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                  m.role === 'user'
                    ? 'bg-emerald-700 text-white rounded-br-sm'
                    : 'bg-[#152018] border border-[#2d5a3d]/40 text-gray-200 rounded-bl-sm'
                }`}
              >
                {m.content}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex justify-start">
              <div className="bg-[#152018] border border-[#2d5a3d]/40 rounded-2xl rounded-bl-sm px-4 py-3">
                <div className="flex gap-1 items-center">
                  <div className="w-2 h-2 bg-emerald-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                  <div className="w-2 h-2 bg-emerald-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                  <div className="w-2 h-2 bg-emerald-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              </div>
            </div>
          )}

          {error && (
            <div className="bg-red-900/30 border border-red-700/40 text-red-400 text-xs rounded-lg px-3 py-2">
              Error: {error}
            </div>
          )}

          <div ref={bottomRef} />
        </div>
      </div>

      {/* Input */}
      <div className="shrink-0 border-t border-[#2d5a3d]/40 px-4 py-3 bg-[#0a1410]">
        <form onSubmit={handleSubmit} className="max-w-2xl mx-auto flex gap-3">
          <input
            type="text"
            value={input}
            onChange={e => setInput(e.target.value)}
            placeholder={apiKey ? 'Ask about the Quran...' : 'Add API key above to chat'}
            disabled={!apiKey || loading}
            className="flex-1 bg-[#152018] border border-[#2d5a3d]/50 text-white text-sm rounded-xl px-4 py-3 outline-none focus:border-emerald-500 disabled:opacity-50 placeholder-gray-600"
          />
          <button
            type="submit"
            disabled={!apiKey || !input.trim() || loading}
            className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white px-5 py-3 rounded-xl transition-colors text-sm font-medium"
          >
            Send
          </button>
        </form>
      </div>
    </div>
  );
}
