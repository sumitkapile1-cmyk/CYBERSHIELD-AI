import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useSearchParams } from 'react-router-dom';
import { Bot, Cpu, Send, Sparkles, UserRound } from 'lucide-react';
import { WorkspaceLayout } from '../components/WorkspaceLayout';
import { TiltCard3D } from '../components/TiltCard3D';
import { useAuth } from '../hooks/useAuth';
import { api } from '../utils/api';

const QUICK_PROMPTS = [
  'How do I spot a phishing email or fake login page?',
  'What should I do if I clicked a suspicious SMS link?',
  'How do UPI and digital payment scams work?',
  'What makes a password strong against hackers?',
];

export function AssistantPage() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const initialScanId = searchParams.get('scanId') || '';

  const [status, setStatus] = useState(null);
  const [historyScans, setHistoryScans] = useState([]);
  const [selectedScanId, setSelectedScanId] = useState(initialScanId);
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content:
        'Hello! I am CYBERSHIELD AI. Ask me anything about phishing, suspicious links, online fraud, malware, or select one of your scan reports above so I can explain it in plain English.',
      provider: 'system',
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    api.getAssistantStatus().then(setStatus).catch(() => null);
    if (user) {
      api
        .getHistory()
        .then((res) => setHistoryScans(res.items || []))
        .catch(() => setHistoryScans([]));
    }
  }, [user]);

  const sendMessage = async (textToSend) => {
    const text = (textToSend ?? input).trim();
    if (!text || sending) return;
    if (!textToSend) setInput('');

    const nextHistory = [...messages, { role: 'user', content: text }];
    setMessages(nextHistory);
    setSending(true);

    try {
      const apiHistory = nextHistory
        .filter((m) => m.provider !== 'system')
        .slice(-8)
        .map(({ role, content }) => ({ role, content }));

      const res = await api.chatAssistant({
        message: text,
        scan_id: selectedScanId || null,
        history: apiHistory.slice(0, -1),
      });

      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: res.reply,
          provider: res.provider,
          isFallback: res.is_fallback,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: `Unable to process request: ${err.message}`,
          provider: 'error',
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <WorkspaceLayout title="AI Cybersecurity Assistant" eyebrow="INTERACTIVE ADVISOR // MODULE E">
      <div className="space-y-4">
        {/* Status & Scan Context Selector */}
        <div className="glass-panel rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs font-mono-cyber">
            <Cpu className="w-4 h-4 text-cyan-400" />
            <span className="text-slate-300">ENGINE:</span>
            <span className="px-2.5 py-1 rounded-lg bg-cyan-500/15 border border-cyan-400/30 text-cyan-300">
              {status?.external_ai_connected
                ? `External AI (${status.provider.toUpperCase()})`
                : 'Local Cybersecurity Knowledge Engine (Fallback Ready)'}
            </span>
          </div>

          {user && (
            <div className="flex items-center gap-2">
              <label className="text-xs font-mono-cyber text-slate-400 shrink-0">
                ATTACH SCAN:
              </label>
              <select
                value={selectedScanId}
                onChange={(e) => setSelectedScanId(e.target.value)}
                className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-1.5 text-xs text-slate-200 max-w-xs outline-none focus:border-cyan-400"
              >
                <option value="">None (General Security Q&amp;A)</option>
                {historyScans.map((s) => (
                  <option key={s.id} value={s.id}>
                    [{s.risk_level}] {s.target_summary.slice(0, 42)}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Quick Prompts */}
        <div className="flex flex-wrap gap-2">
          {QUICK_PROMPTS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => sendMessage(q)}
              className="px-3 py-1.5 rounded-xl bg-slate-900/90 border border-cyan-500/25 text-xs text-cyan-200 hover:border-cyan-400 transition cursor-pointer flex items-center gap-1.5"
            >
              <Sparkles className="w-3 h-3 text-cyan-400" />
              {q}
            </button>
          ))}
        </div>

        {/* Chat Container */}
        <TiltCard3D maxTilt={1.5} className="glass-panel cyber-hud-corners rounded-2xl p-4 sm:p-6 flex flex-col h-[500px]">
          <div className="flex-1 overflow-y-auto space-y-4 pr-1">
            {messages.map((m, idx) => {
              const isUser = m.role === 'user';
              return (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, y: 10, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                  className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  {!isUser && (
                    <span className="w-8 h-8 rounded-xl bg-cyan-500/15 border border-cyan-400/35 grid place-items-center text-cyan-300 shrink-0 mt-0.5">
                      <Bot className="w-4 h-4" />
                    </span>
                  )}
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                      isUser
                        ? 'bg-gradient-to-r from-cyan-500/25 to-violet-500/25 border border-cyan-400/35 text-white'
                        : 'bg-slate-950/85 border border-slate-800 text-slate-200'
                    }`}
                  >
                    {m.content}
                    {!isUser && m.provider && m.provider !== 'system' && (
                      <p className="mt-2 text-[10px] font-mono-cyber text-slate-500">
                        Source: {m.isFallback ? 'Local Cybersecurity Engine (Fallback)' : m.provider}
                      </p>
                    )}
                  </div>
                  {isUser && (
                    <span className="w-8 h-8 rounded-xl bg-violet-500/15 border border-violet-400/35 grid place-items-center text-violet-300 shrink-0 mt-0.5">
                      <UserRound className="w-4 h-4" />
                    </span>
                  )}
                </motion.div>
              );
            })}
            {sending && (
              <div className="text-xs font-mono-cyber text-cyan-300 animate-pulse pl-11">
                CYBERSHIELD AI is analyzing...
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="mt-4 pt-3 border-t border-slate-800 flex gap-2.5"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about phishing, suspicious links, malware, or your attached scan report..."
              className="flex-1 rounded-xl bg-slate-950 border border-slate-700 px-4 py-3 text-sm text-white placeholder-slate-500 outline-none focus:border-cyan-400"
            />
            <button
              type="submit"
              disabled={sending || input.trim().length < 2}
              className="px-5 py-3 rounded-xl bg-gradient-to-r from-cyan-400 to-violet-500 text-slate-950 font-bold text-sm hover:shadow-[0_0_20px_rgba(34,211,238,0.35)] transition disabled:opacity-50 cursor-pointer flex items-center gap-1.5"
            >
              <Send className="w-4 h-4" />
              Send
            </button>
          </form>
        </TiltCard3D>
      </div>
    </WorkspaceLayout>
  );
}
