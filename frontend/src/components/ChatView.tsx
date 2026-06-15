"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { Send, Bot, User, Zap, BookOpen, Coffee, Calendar, GraduationCap, RefreshCw } from "lucide-react";
import { streamChat, ChatMessage } from "@/lib/api";
import clsx from "clsx";

interface Message {
  role: "user" | "assistant";
  content: string;
  toolCalls?: { tool: string; result?: unknown }[];
  streaming?: boolean;
}

const SUGGESTIONS = [
  { icon: BookOpen, text: "Is 'Clean Code' available in the library?", color: "text-blue-400" },
  { icon: Coffee, text: "What's for lunch today? Show me veg options.", color: "text-orange-400" },
  { icon: Calendar, text: "What workshops are happening this week?", color: "text-violet-400" },
  { icon: GraduationCap, text: "When is my next exam and what are my deadlines?", color: "text-teal-400" },
  { icon: BookOpen, text: "Find me a study room for 8 people with a projector.", color: "text-blue-400" },
  { icon: Calendar, text: "Are there any hackathons coming up with seats left?", color: "text-violet-400" },
];

function ToolBadge({ name }: { name: string }) {
  const label = name.replace("__", " → ").replace(/_/g, " ");
  const colors: Record<string, string> = {
    library: "bg-blue-500/15 text-blue-400 border-blue-500/20",
    cafeteria: "bg-orange-500/15 text-orange-400 border-orange-500/20",
    events: "bg-violet-500/15 text-violet-400 border-violet-500/20",
    academics: "bg-teal-500/15 text-teal-400 border-teal-500/20",
  };
  const server = name.split("__")[0];
  return (
    <span className={clsx("inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full border font-mono mr-1 mb-1", colors[server] || "bg-navy-700 text-chalk-200 border-navy-600")}>
      <Zap size={8} />
      {label}
    </span>
  );
}

function formatMessage(text: string) {
  // Simple formatting: bold, bullet points
  const lines = text.split("\n");
  return lines.map((line, i) => {
    if (line.startsWith("### ")) return <h3 key={i} className="text-gold-400 font-semibold mt-3 mb-1 text-sm">{line.slice(4)}</h3>;
    if (line.startsWith("## ")) return <h3 key={i} className="text-gold-400 font-semibold mt-2 mb-1 text-sm">{line.slice(3)}</h3>;
    if (line.startsWith("- ") || line.startsWith("• ")) {
      return <li key={i} className="text-chalk-200 text-sm ml-2">{line.slice(2)}</li>;
    }
    if (line.startsWith("**") && line.endsWith("**")) {
      return <p key={i} className="font-semibold text-chalk-50 text-sm">{line.slice(2, -2)}</p>;
    }
    if (line === "") return <br key={i} />;

    // Inline bold
    const parts = line.split(/(\*\*[^*]+\*\*)/g);
    return (
      <p key={i} className="text-chalk-100 text-sm leading-relaxed">
        {parts.map((part, j) =>
          part.startsWith("**") && part.endsWith("**")
            ? <strong key={j} className="text-chalk-50 font-semibold">{part.slice(2, -2)}</strong>
            : part
        )}
      </p>
    );
  });
}

export default function ChatView() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const scrollToBottom = useCallback(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => { scrollToBottom(); }, [messages, scrollToBottom]);

  const sendMessage = useCallback(async (text: string) => {
    if (!text.trim() || isStreaming) return;

    const userMsg: Message = { role: "user", content: text.trim() };
    const assistantMsg: Message = { role: "assistant", content: "", toolCalls: [], streaming: true };

    setMessages((prev) => [...prev, userMsg, assistantMsg]);
    setInput("");
    setIsStreaming(true);

    // Build history for API (exclude streaming placeholder)
    const history: ChatMessage[] = [...messages, userMsg].map((m) => ({
      role: m.role,
      content: m.content,
    }));

    try {
      await streamChat(history, (event) => {
        if (event.type === "text") {
          setMessages((prev) => {
            const copy = [...prev];
            const last = { ...copy[copy.length - 1] };
            last.content += (event.data as { text: string }).text;
            copy[copy.length - 1] = last;
            return copy;
          });
        } else if (event.type === "tool_call") {
          setMessages((prev) => {
            const copy = [...prev];
            const last = { ...copy[copy.length - 1] };
            last.toolCalls = [...(last.toolCalls || []), { tool: (event.data as { tool: string }).tool }];
            copy[copy.length - 1] = last;
            return copy;
          });
        }
      });
    } catch (err) {
      setMessages((prev) => {
        const copy = [...prev];
        const last = { ...copy[copy.length - 1] };
        last.content = `Error: ${err instanceof Error ? err.message : "Something went wrong"}. Make sure the gateway server is running.`;
        last.streaming = false;
        copy[copy.length - 1] = last;
        return copy;
      });
    } finally {
      setMessages((prev) => {
        const copy = [...prev];
        const last = { ...copy[copy.length - 1] };
        last.streaming = false;
        copy[copy.length - 1] = last;
        return copy;
      });
      setIsStreaming(false);
    }
  }, [messages, isStreaming]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  const clearChat = () => {
    setMessages([]);
    setIsStreaming(false);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-5rem)] max-h-[800px]">
      {/* Header */}
      <div className="glass-card px-5 py-4 mb-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-gold-400 to-gold-600 flex items-center justify-center shadow-lg">
            <Bot size={18} className="text-navy-950" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-chalk-50">CampusAI Assistant</h2>
            <p className="text-xs text-chalk-200/50 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Connected to 4 campus systems
            </p>
          </div>
        </div>
        {messages.length > 0 && (
          <button
            onClick={clearChat}
            className="flex items-center gap-1.5 text-xs text-chalk-200/50 hover:text-chalk-200 transition-colors px-2 py-1 rounded-lg hover:bg-navy-700/50"
          >
            <RefreshCw size={12} />
            Clear
          </button>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto space-y-4 pr-1">
        {messages.length === 0 && (
          <div className="space-y-5 py-4">
            <div className="text-center">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-gold-400/20 to-gold-600/10 border border-gold-500/20 flex items-center justify-center mb-3">
                <Zap size={28} className="text-gold-400" />
              </div>
              <h3 className="text-base font-semibold text-chalk-50 mb-1">Ask me anything about campus</h3>
              <p className="text-sm text-chalk-200/50">I'll query the right systems in real-time for you.</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {SUGGESTIONS.map(({ icon: Icon, text, color }, i) => (
                <button
                  key={i}
                  onClick={() => sendMessage(text)}
                  className="flex items-start gap-3 p-3 rounded-xl glass-card hover:bg-navy-700/60 border hover:border-navy-500/60 transition-all text-left group"
                >
                  <Icon size={14} className={clsx("shrink-0 mt-0.5", color)} />
                  <span className="text-xs text-chalk-200 group-hover:text-chalk-50 leading-relaxed transition-colors">{text}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg, i) => (
          <div
            key={i}
            className={clsx("flex gap-3 animate-fade-up", msg.role === "user" ? "flex-row-reverse" : "flex-row")}
          >
            {/* Avatar */}
            <div className={clsx(
              "w-7 h-7 rounded-full shrink-0 flex items-center justify-center mt-1",
              msg.role === "user"
                ? "bg-gradient-to-br from-accent-violet to-accent-teal"
                : "bg-gradient-to-br from-gold-400 to-gold-600"
            )}>
              {msg.role === "user" ? <User size={12} className="text-white" /> : <Bot size={12} className="text-navy-950" />}
            </div>

            <div className="flex-1 max-w-[90%]">
              {/* Tool calls */}
              {msg.role === "assistant" && msg.toolCalls && msg.toolCalls.length > 0 && (
                <div className="mb-2 flex flex-wrap">
                  {msg.toolCalls.map((tc, j) => (
                    <ToolBadge key={j} name={tc.tool} />
                  ))}
                </div>
              )}

              {/* Bubble */}
              <div className={msg.role === "user" ? "chat-bubble-user" : "chat-bubble-ai"}>
                {msg.content ? (
                  <div className="ai-content space-y-0.5">
                    {formatMessage(msg.content)}
                  </div>
                ) : msg.streaming ? (
                  <div className="flex items-center gap-1.5 py-1">
                    <span className="typing-dot" />
                    <span className="typing-dot" />
                    <span className="typing-dot" />
                  </div>
                ) : (
                  <p className="text-sm text-chalk-200/50 italic">No response</p>
                )}
              </div>
            </div>
          </div>
        ))}

        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="mt-4 glass-card p-2 flex items-end gap-2">
        <textarea
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask about books, food, events, exams..."
          rows={1}
          disabled={isStreaming}
          className="flex-1 bg-transparent text-chalk-100 placeholder-chalk-200/30 text-sm resize-none outline-none px-3 py-2 min-h-[40px] max-h-[120px] overflow-y-auto disabled:opacity-50"
          style={{ lineHeight: "1.5" }}
        />
        <button
          onClick={() => sendMessage(input)}
          disabled={!input.trim() || isStreaming}
          className="w-9 h-9 rounded-xl bg-gold-500 hover:bg-gold-400 disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center shrink-0 transition-colors shadow-lg shadow-gold-500/20"
        >
          <Send size={15} className="text-navy-950" />
        </button>
      </div>
      <p className="text-[10px] text-chalk-200/30 text-center mt-2">Press Enter to send · Shift+Enter for new line</p>
    </div>
  );
}
