"use client";

import { useState, useRef, useEffect, useCallback } from "react";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
}

function ThinkingIndicator() {
  return (
    <div className="flex justify-start chat-message-enter">
      <div className="flex items-center gap-1 py-2">
        <span className="ai-dot h-1.5 w-1.5 rounded-full bg-foreground/40" />
        <span className="ai-dot h-1.5 w-1.5 rounded-full bg-foreground/40" />
        <span className="ai-dot h-1.5 w-1.5 rounded-full bg-foreground/40" />
      </div>
    </div>
  );
}

function SendIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 19V5M5 12l7-7 7 7" />
    </svg>
  );
}

const SUGGESTIONS = [
  "What do you design?",
  "Tell me about your process",
  "What tools do you use?",
];

export function Chat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isThinking, setIsThinking] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingId, setStreamingId] = useState<string | null>(null);
  const [isScrolled, setIsScrolled] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const seenMessagesRef = useRef<Set<string>>(new Set());

  const isLoading = isThinking || isStreaming;
  const hasMessages = messages.length > 0 || isThinking;

  // Auto-resize textarea
  useEffect(() => {
    const ta = textareaRef.current;
    if (ta) {
      ta.style.height = "auto";
      ta.style.height = ta.scrollHeight + "px";
    }
  }, [input]);

  // Auto-scroll to bottom — use scrollTop instead of scrollIntoView
  // to prevent the page itself from scrolling
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (el) {
      el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    }
  }, [messages, isThinking]);

  // Refocus input when container reveals
  useEffect(() => {
    if (hasMessages) textareaRef.current?.focus();
  }, [hasMessages]);

  // Track scroll position for mask
  const handleScroll = useCallback(() => {
    const el = scrollContainerRef.current;
    if (el) setIsScrolled(el.scrollTop > 10);
  }, []);

  async function handleSubmit(e?: React.FormEvent, directText?: string) {
    e?.preventDefault();
    const text = (directText ?? input).trim();
    if (!text || isLoading) return;

    const userMessage: Message = {
      id: crypto.randomUUID(),
      role: "user",
      content: text,
    };

    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);
    setInput("");
    setIsThinking(true);

    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }

    const assistantId = crypto.randomUUID();

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: updatedMessages.map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });

      if (!res.ok || !res.body) throw new Error("Chat request failed");

      setIsThinking(false);
      setIsStreaming(true);
      setStreamingId(assistantId);

      const assistantMessage: Message = {
        id: assistantId,
        role: "assistant",
        content: "",
      };
      setMessages((prev) => [...prev, assistantMessage]);

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let accumulated = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        accumulated += decoder.decode(value, { stream: true });

        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId ? { ...m, content: accumulated } : m
          )
        );
      }
    } catch (error) {
      console.error("Chat error:", error);
      setIsThinking(false);
      setMessages((prev) => [
        ...prev,
        {
          id: assistantId,
          role: "assistant",
          content: "Sorry, something went wrong. Please try again.",
        },
      ]);
    } finally {
      setIsStreaming(false);
      setStreamingId(null);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  }

  const inputField = (
    <form onSubmit={handleSubmit} className="w-full">
      <div
        className="relative rounded-2xl border border-border bg-background shadow-sm
          transition-all duration-200
          focus-within:shadow-md focus-within:border-foreground/30"
      >
        <textarea
          ref={textareaRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={hasMessages ? "What else would you like to know?" : "Ask me anything about my work..."}
          rows={1}
          disabled={isLoading}
          className="w-full bg-transparent px-4 pr-12 text-sm text-foreground
            placeholder:text-tertiary resize-none focus:outline-none
            min-h-[48px] max-h-32 leading-[48px]"
        />
        <button
          type="submit"
          disabled={isLoading || !input.trim()}
          className="absolute right-3 top-1/2 -translate-y-1/2 rounded-xl bg-foreground text-background
            p-1.5 transition-all duration-200
            hover:opacity-80 disabled:opacity-30 disabled:cursor-not-allowed"
        >
          <SendIcon />
        </button>
      </div>
    </form>
  );

  return (
    <div className="flex flex-col gap-2">
      {/* Suggestion pills — left-aligned, disappear on chat */}
      {!hasMessages && (
        <div className="flex flex-wrap gap-2">
          {SUGGESTIONS.map((suggestion) => (
            <button
              key={suggestion}
              onClick={() => handleSubmit(undefined, suggestion)}
              className="rounded-full border border-border px-3 py-1 text-xs text-secondary
                hover:bg-surface hover:text-foreground transition-colors duration-150"
            >
              {suggestion}
            </button>
          ))}
        </div>
      )}

      {/* Container — invisible wrapper at rest, reveals with border on send */}
      <div
        className={`flex flex-col rounded-2xl
          transition-all duration-500 ease-out
          ${hasMessages
            ? "h-[340px] border border-border overflow-hidden"
            : "border border-transparent"}`}
      >
        {/* Messages area — squeezed to 0 when compact, fills space when expanded */}
        <div
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className={`flex-1 min-h-0 overflow-y-auto overscroll-contain scroll-smooth
            ${hasMessages ? "p-4" : ""}
            [&::-webkit-scrollbar]:w-1.5
            [&::-webkit-scrollbar-track]:bg-transparent
            [&::-webkit-scrollbar-thumb]:rounded-full
            [&::-webkit-scrollbar-thumb]:bg-border
            ${isScrolled ? "chat-scroll-mask" : ""}`}
        >
          {messages.map((message, index) => {
            const isAssistant = message.role === "assistant";
            const isCurrentlyStreaming =
              isStreaming && message.id === streamingId;
            const prevRole = index > 0 ? messages[index - 1].role : null;
            const isNewSpeaker = prevRole !== message.role;

            const isNew = !seenMessagesRef.current.has(message.id);
            if (isNew) seenMessagesRef.current.add(message.id);

            return (
              <div
                key={message.id}
                className={`${isNewSpeaker && index > 0 ? "mt-5" : "mt-1.5"} ${index === 0 ? "mt-0" : ""} ${isNew ? "chat-message-enter" : ""}`}
              >
                {isAssistant ? (
                  <div className="flex justify-start">
                    <div className="max-w-[85%] text-[15px] leading-relaxed text-foreground/90 whitespace-pre-wrap">
                      {message.content}
                      {isCurrentlyStreaming && (
                        <span className="inline-block w-[3px] h-[18px] bg-foreground/60 ml-0.5 align-middle rounded-full animate-cursor-blink" />
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="flex justify-end">
                    <div className="max-w-[85%] rounded-2xl bg-foreground text-background px-4 py-2.5 text-[15px] leading-relaxed whitespace-pre-wrap">
                      {message.content}
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {isThinking && (
            <div className="mt-5">
              <ThinkingIndicator />
            </div>
          )}
        </div>

        {/* Input — always at bottom of container */}
        <div className={hasMessages ? "p-3 pt-2" : ""}>
          {inputField}
        </div>
      </div>
    </div>
  );
}
