import React, { useEffect, useState } from 'react';
import { Bot, Send, Sparkles } from 'lucide-react';
import { api } from '../services/api';
import { DecryptedText } from '../components/reactbits/DecryptedText';
import { SpotlightCard } from '../components/reactbits/SpotlightCard';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  provider?: string;
}

export function AIAssistantPage() {
  const [prompt, setPrompt] = useState('');
  const [mode, setMode] = useState<'explain' | 'summarize' | 'remediate' | 'report'>('explain');
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content:
        'Cyber Sentinel X AI Security Assistant online. Ask me to explain findings, recommend defensive remediation, or draft an incident summary.',
      provider: 'system',
    },
  ]);
  const [activeProvider, setActiveProvider] = useState('auto');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api
      .get<{ active_provider: string }>('/ai/status')
      .then((res) => setActiveProvider(res.active_provider))
      .catch(() => {});
  }, []);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;
    const userMsg = prompt.trim();
    setMessages((prev) => [...prev, { role: 'user', content: userMsg }]);
    setPrompt('');
    setLoading(true);
    try {
      const res = await api.post<{ analysis: string; provider: string }>('/ai/analyze', {
        prompt: userMsg,
        mode,
      });
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: res.analysis, provider: res.provider },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: err instanceof Error ? err.message : 'AI analysis failed',
          provider: 'error',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">
            <DecryptedText text="AI SECURITY ASSISTANT" />
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Explain threat indicators, summarize incidents, and generate defensive remediation playbooks.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1.5 font-mono text-xs text-cyan-300">
          <Sparkles className="h-3.5 w-3.5" />
          Active Engine: {activeProvider.toUpperCase()}
        </div>
      </div>

      <SpotlightCard className="flex h-[540px] flex-col p-5">
        <div className="mb-3 flex flex-wrap gap-2">
          {(['explain', 'summarize', 'remediate', 'report'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`rounded-lg px-3 py-1.5 font-mono text-xs uppercase transition ${
                mode === m
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                  : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-slate-200'
              }`}
            >
              {m}
            </button>
          ))}
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto rounded-lg border border-slate-800/80 bg-slate-950/70 p-4">
          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-xl px-4 py-3 text-xs ${
                  msg.role === 'user'
                    ? 'bg-cyan-500/20 text-cyan-100 border border-cyan-500/30'
                    : 'bg-slate-900/90 text-slate-200 border border-slate-800'
                }`}
              >
                {msg.role === 'assistant' && (
                  <div className="mb-1 flex items-center gap-1.5 font-mono text-[10px] uppercase text-cyan-400">
                    <Bot className="h-3 w-3" />
                    Sentinel AI • {msg.provider}
                  </div>
                )}
                <pre className="whitespace-pre-wrap font-sans leading-relaxed">{msg.content}</pre>
              </div>
            </div>
          ))}
          {loading && (
            <div className="font-mono text-xs text-cyan-400 animate-pulse">
              Synthesizing defensive intelligence...
            </div>
          )}
        </div>

        <form onSubmit={handleSend} className="mt-3 flex gap-2">
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Ask about SPF/DMARC failures, exposed port 6379, or CVE-2024-3094..."
            className="flex-1 rounded-lg border border-slate-800 bg-slate-950/80 px-4 py-2.5 text-sm text-white outline-none focus:border-cyan-500"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
            Send
          </button>
        </form>
      </SpotlightCard>
    </div>
  );
}
