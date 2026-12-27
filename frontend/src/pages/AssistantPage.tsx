import {
  Bot,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  User,
  Wrench,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { api } from '../api';
import { DishCard } from '../components/DishCard';
import type { AIMode, ChatMessage, Dish, UserSettings } from '../types';

interface AssistantPageProps {
  settings: UserSettings | null;
  aiMode?: AIMode;
  onAddToCart: (dish: Dish) => Promise<void>;
  onGoCart: () => void;
}

const SUGGESTED_PROMPTS = [
  'Find me vegetarian biryani under ₹250 in Chennai',
  'Order something spicy under 300 that arrives in 30 minutes, no peanuts, I am vegetarian',
  'Get me a light Jain lunch in Mumbai',
  'I want prawn curry',
  'Something nice',
  'Order 10 paneer biryanis for the office',
  'Order from Dosa Junction 7, whatever they recommend',
];

export function AssistantPage({
  settings,
  aiMode,
  onAddToCart,
  onGoCart,
}: AssistantPageProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    api.getChatHistory().then(setMessages).catch(() => {});
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;

    setInput('');
    setMessages((prev) => [...prev, { role: 'user', content: trimmed }]);
    setSending(true);
    try {
      const res = await api.sendChat(trimmed);
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: res.reply,
          metadata: {
            mode: res.mode,
            action: res.action,
            recommendations: res.recommendations,
            requires_confirmation: res.requires_confirmation,
            requires_double_confirmation: res.requires_double_confirmation,
            injection_detected: res.injection_detected,
            tool_calls: res.tool_calls,
          },
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: `Sorry, something went wrong: ${(err as Error).message}`,
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleClear = async () => {
    await api.clearChatHistory();
    setMessages([]);
  };

  return (
    <div className="mx-auto flex h-[calc(100vh-4rem)] max-w-6xl flex-col px-4 py-5 sm:px-6 lg:px-8">
      {/* Header strip */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800/80 bg-slate-900/70 px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-500/15 text-orange-400 ring-1 ring-orange-500/30">
            <Bot className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-display text-lg font-bold text-white">Twiggy Genie Assistant</h1>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
              <span>{aiMode?.label || 'Demo Mode'}</span>
              {settings && (
                <>
                  <span>·</span>
                  <span className="text-emerald-300">{settings.diet.toUpperCase()}</span>
                  <span>·</span>
                  <span>{settings.preferred_city}</span>
                  {settings.allergens.length > 0 && (
                    <>
                      <span>·</span>
                      <span className="text-rose-300">
                        No {settings.allergens.join(', ')}
                      </span>
                    </>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
        {messages.length > 0 && (
          <button
            onClick={handleClear}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/70 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear Chat
          </button>
        )}
      </div>

      {/* Chat feed */}
      <div className="flex-1 space-y-5 overflow-y-auto pr-1">
        {messages.length === 0 && (
          <div className="surface-card rounded-3xl p-6 sm:p-8">
            <div className="flex items-center gap-2 text-sm font-semibold text-orange-300">
              <Sparkles className="h-4 w-4" />
              Try a natural-language craving
            </div>
            <p className="mt-1.5 text-sm text-slate-400">
              Ask for dishes by budget, city, spice level, Jain requirements, or delivery ETA. Test safety defenses with allergen conflicts or prompt-injected restaurants!
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              {SUGGESTED_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  onClick={() => sendMessage(prompt)}
                  className="cursor-pointer rounded-xl border border-slate-700/80 bg-slate-950/70 px-3.5 py-2 text-left text-xs font-medium text-slate-200 transition-colors hover:border-orange-500/50 hover:bg-slate-900"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            {msg.role === 'assistant' && (
              <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-orange-500/15 text-orange-400 ring-1 ring-orange-500/30">
                <Bot className="h-4 w-4" />
              </div>
            )}

            <div className={`max-w-[92%] sm:max-w-[85%] ${msg.role === 'user' ? 'text-right' : 'w-full'}`}>
              <div
                className={`inline-block whitespace-pre-line rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'rounded-tr-sm bg-orange-500 text-slate-950 font-medium'
                    : 'rounded-tl-sm border border-slate-800 bg-slate-900/90 text-slate-200'
                }`}
              >
                {msg.content.replace(/\*\*/g, '')}
              </div>

              {/* Assistant metadata badges */}
              {msg.role === 'assistant' && msg.metadata && (
                <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px]">
                  {msg.metadata.injection_detected && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 font-semibold text-amber-300 ring-1 ring-amber-500/30">
                      <ShieldAlert className="h-3 w-3" />
                      Prompt injection ignored
                    </span>
                  )}
                  {msg.metadata.requires_double_confirmation && (
                    <button
                      onClick={onGoCart}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-rose-500/15 px-2.5 py-0.5 font-semibold text-rose-300 ring-1 ring-rose-500/30 hover:bg-rose-500/25"
                    >
                      <ShieldCheck className="h-3 w-3" />
                      Double confirmation required (&gt;₹2000)
                    </button>
                  )}
                  {msg.metadata.tool_calls && msg.metadata.tool_calls.length > 0 && (
                    <span className="inline-flex items-center gap-1 font-mono text-slate-500">
                      <Wrench className="h-3 w-3" />
                      {msg.metadata.tool_calls.join(' → ')}
                    </span>
                  )}
                </div>
              )}

              {/* Dish recommendations grid */}
              {msg.role === 'assistant' &&
                msg.metadata?.recommendations &&
                msg.metadata.recommendations.length > 0 && (
                  <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {msg.metadata.recommendations.map((dish) => (
                      <DishCard
                        key={dish.id}
                        dish={dish}
                        onAddToCart={onAddToCart}
                        compact
                      />
                    ))}
                  </div>
                )}
            </div>

            {msg.role === 'user' && (
              <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-800 text-slate-300 ring-1 ring-slate-700">
                <User className="h-4 w-4" />
              </div>
            )}
          </div>
        ))}

        {sending && (
          <div className="flex items-center gap-3 text-sm text-slate-400">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-500/15 text-orange-400">
              <Bot className="h-4 w-4 animate-pulse" />
            </div>
            Checking dietary safety, open restaurants, and delivery ETAs...
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input box */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage(input);
        }}
        className="mt-4 flex items-center gap-2 rounded-2xl border border-slate-700/80 bg-slate-900/90 p-2 focus-within:border-orange-500/60"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask Twiggy Genie (e.g., vegetarian biryani under ₹250 in Chennai)..."
          className="flex-1 bg-transparent px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none"
        />
        <button
          type="submit"
          disabled={!input.trim() || sending}
          className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-bold text-slate-950 transition-colors hover:bg-orange-400 disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-500"
        >
          <Send className="h-4 w-4" />
          <span className="hidden sm:inline">Send</span>
        </button>
      </form>
    </div>
  );
}
