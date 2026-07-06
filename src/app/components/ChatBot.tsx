"use client";

import { useState, useRef, useEffect } from "react";

interface Message {
  role: "user" | "bot";
  text: string;
}

export default function ChatBot() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    { role: "bot", text: "Xin chào! Tôi là trợ lý AI. Tôi có thể giúp gì cho bạn?" },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const sessionId = useRef("s-" + Math.random().toString(36).slice(2, 9));
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading, open]);

  const send = async () => {
    const text = input.trim();
    if (!text || loading) return;
    setInput("");
    setMessages((prev) => [...prev, { role: "user", text }]);
    setLoading(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, sessionId: sessionId.current }),
      });
      const data = await res.json();
      setMessages((prev) => [...prev, { role: "bot", text: data.reply ?? "Có lỗi xảy ra." }]);
    } catch {
      setMessages((prev) => [...prev, { role: "bot", text: "Không thể kết nối server." }]);
    }
    setLoading(false);
  };

  const clearChat = async () => {
    await fetch("/api/chat", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId: sessionId.current }),
    });
    setMessages([{ role: "bot", text: "Đã xóa cuộc trò chuyện. Tôi có thể giúp gì cho bạn?" }]);
  };

  return (
    <>
      {/* Nút mở chat - góc phải dưới, to hơn */}
      <button
        onClick={() => setOpen((v) => !v)}
        aria-label="Mở chatbot AI"
        style={{
          position: "fixed",
          bottom: "28px",
          right: "28px",
          zIndex: 9999,
          width: "68px",
          height: "68px",
          borderRadius: "50%",
          background: "linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)",
          border: "none",
          cursor: "pointer",
          boxShadow: "0 8px 24px rgba(37,99,235,0.45), 0 2px 8px rgba(0,0,0,0.15)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          transition: "transform 0.2s, box-shadow 0.2s",
        }}
        onMouseEnter={e => (e.currentTarget.style.transform = "scale(1.1)")}
        onMouseLeave={e => (e.currentTarget.style.transform = "scale(1)")}
      >
        {open ? (
          // Icon X khi mở
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
            <path d="M18 6L6 18M6 6l12 12" stroke="white" strokeWidth="2.5" strokeLinecap="round"/>
          </svg>
        ) : (
          // Icon Robot AI
          <svg width="38" height="38" viewBox="0 0 64 64" fill="none">
            {/* Ăng-ten */}
            <line x1="32" y1="8" x2="32" y2="16" stroke="white" strokeWidth="2.5" strokeLinecap="round"/>
            <circle cx="32" cy="6" r="3" fill="white"/>
            {/* Đầu robot */}
            <rect x="14" y="16" width="36" height="26" rx="8" fill="white" fillOpacity="0.95"/>
            {/* Mắt trái */}
            <circle cx="24" cy="27" r="4" fill="#2563eb"/>
            <circle cx="24" cy="27" r="2" fill="white"/>
            {/* Mắt phải */}
            <circle cx="40" cy="27" r="4" fill="#2563eb"/>
            <circle cx="40" cy="27" r="2" fill="white"/>
            {/* Miệng */}
            <rect x="23" y="35" width="18" height="3" rx="1.5" fill="#2563eb" fillOpacity="0.6"/>
            {/* Thân */}
            <rect x="20" y="44" width="24" height="14" rx="5" fill="white" fillOpacity="0.8"/>
            {/* Nút thân */}
            <circle cx="27" cy="51" r="2" fill="#2563eb" fillOpacity="0.5"/>
            <circle cx="32" cy="51" r="2" fill="#2563eb" fillOpacity="0.5"/>
            <circle cx="37" cy="51" r="2" fill="#2563eb" fillOpacity="0.5"/>
            {/* Tai */}
            <rect x="8" y="22" width="6" height="12" rx="3" fill="white" fillOpacity="0.8"/>
            <rect x="50" y="22" width="6" height="12" rx="3" fill="white" fillOpacity="0.8"/>
          </svg>
        )}
        {/* Badge chấm xanh online */}
        {!open && (
          <span style={{
            position: "absolute",
            top: "6px",
            right: "6px",
            width: "14px",
            height: "14px",
            borderRadius: "50%",
            background: "#22c55e",
            border: "2px solid white",
          }}/>
        )}
      </button>

      {/* Panel chat */}
      {open && (
        <div style={{
          position: "fixed",
          bottom: "112px",
          right: "28px",
          zIndex: 9998,
          width: "360px",
          height: "520px",
          display: "flex",
          flexDirection: "column",
          borderRadius: "20px",
          boxShadow: "0 20px 60px rgba(0,0,0,0.15), 0 4px 16px rgba(0,0,0,0.1)",
          border: "1px solid #e5e7eb",
          background: "white",
          overflow: "hidden",
        }}>

          {/* Header */}
          <div style={{
            display: "flex",
            alignItems: "center",
            gap: "12px",
            padding: "14px 16px",
            borderBottom: "1px solid #f3f4f6",
            background: "linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)",
          }}>
            {/* Avatar robot nhỏ */}
            <div style={{
              width: "42px",
              height: "42px",
              borderRadius: "50%",
              background: "rgba(255,255,255,0.2)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}>
              <svg width="26" height="26" viewBox="0 0 64 64" fill="none">
                <line x1="32" y1="4" x2="32" y2="12" stroke="white" strokeWidth="3" strokeLinecap="round"/>
                <circle cx="32" cy="3" r="3" fill="white"/>
                <rect x="12" y="12" width="40" height="28" rx="8" fill="white" fillOpacity="0.9"/>
                <circle cx="23" cy="25" r="4" fill="#2563eb"/>
                <circle cx="23" cy="25" r="2" fill="white"/>
                <circle cx="41" cy="25" r="4" fill="#2563eb"/>
                <circle cx="41" cy="25" r="2" fill="white"/>
                <rect x="22" y="33" width="20" height="3" rx="1.5" fill="#2563eb" fillOpacity="0.5"/>
                <rect x="8" y="18" width="4" height="12" rx="2" fill="white" fillOpacity="0.7"/>
                <rect x="52" y="18" width="4" height="12" rx="2" fill="white" fillOpacity="0.7"/>
              </svg>
            </div>
            <div style={{ flex: 1 }}>
              <p style={{ margin: 0, fontWeight: 600, fontSize: "15px", color: "white" }}>Trợ lý AI</p>
              <p style={{ margin: 0, fontSize: "12px", color: "rgba(255,255,255,0.8)", display: "flex", alignItems: "center", gap: "4px" }}>
                <span style={{ width: "7px", height: "7px", borderRadius: "50%", background: "#4ade80", display: "inline-block" }}/>
                Đang hoạt động
              </p>
            </div>
            <button
              onClick={clearChat}
              title="Xóa lịch sử"
              style={{ background: "none", border: "none", cursor: "pointer", color: "rgba(255,255,255,0.7)", fontSize: "18px", padding: "4px" }}
            >
              🗑
            </button>
          </div>

          {/* Messages */}
          <div style={{
            flex: 1,
            overflowY: "auto",
            padding: "16px",
            display: "flex",
            flexDirection: "column",
            gap: "12px",
            background: "#f9fafb",
          }}>
            {messages.map((msg, i) => (
              <div key={i} style={{ display: "flex", justifyContent: msg.role === "user" ? "flex-end" : "flex-start", alignItems: "flex-end", gap: "8px" }}>
                {msg.role === "bot" && (
                  <div style={{
                    width: "28px", height: "28px", borderRadius: "50%",
                    background: "#2563eb", display: "flex", alignItems: "center",
                    justifyContent: "center", flexShrink: 0,
                  }}>
                    <svg width="16" height="16" viewBox="0 0 64 64" fill="none">
                      <rect x="12" y="12" width="40" height="28" rx="8" fill="white" fillOpacity="0.9"/>
                      <circle cx="23" cy="25" r="4" fill="#2563eb"/>
                      <circle cx="23" cy="25" r="2" fill="white"/>
                      <circle cx="41" cy="25" r="4" fill="#2563eb"/>
                      <circle cx="41" cy="25" r="2" fill="white"/>
                    </svg>
                  </div>
                )}
                <div style={{
                  maxWidth: "75%",
                  padding: "10px 14px",
                  borderRadius: msg.role === "user" ? "18px 18px 4px 18px" : "18px 18px 18px 4px",
                  background: msg.role === "user" ? "#2563eb" : "white",
                  color: msg.role === "user" ? "white" : "#1f2937",
                  fontSize: "14px",
                  lineHeight: "1.5",
                  whiteSpace: "pre-wrap",
                  boxShadow: "0 1px 4px rgba(0,0,0,0.08)",
                }}>
                  {msg.text}
                </div>
              </div>
            ))}

            {/* Typing indicator */}
            {loading && (
              <div style={{ display: "flex", alignItems: "flex-end", gap: "8px" }}>
                <div style={{ width: "28px", height: "28px", borderRadius: "50%", background: "#2563eb", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <svg width="16" height="16" viewBox="0 0 64 64" fill="none">
                    <rect x="12" y="12" width="40" height="28" rx="8" fill="white" fillOpacity="0.9"/>
                    <circle cx="23" cy="25" r="4" fill="#2563eb"/>
                    <circle cx="23" cy="25" r="2" fill="white"/>
                    <circle cx="41" cy="25" r="4" fill="#2563eb"/>
                    <circle cx="41" cy="25" r="2" fill="white"/>
                  </svg>
                </div>
                <div style={{ background: "white", borderRadius: "18px 18px 18px 4px", padding: "12px 16px", boxShadow: "0 1px 4px rgba(0,0,0,0.08)", display: "flex", gap: "5px", alignItems: "center" }}>
                  {[0, 1, 2].map((i) => (
                    <span key={i} style={{
                      width: "7px", height: "7px", borderRadius: "50%", background: "#9ca3af",
                      display: "inline-block",
                      animation: "bounce 1.2s infinite",
                      animationDelay: `${i * 0.2}s`,
                    }}/>
                  ))}
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Input */}
          <div style={{
            display: "flex",
            gap: "8px",
            padding: "12px 14px",
            borderTop: "1px solid #f3f4f6",
            background: "white",
          }}>
            <input
              type="text"
              placeholder="Nhập tin nhắn..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
              disabled={loading}
              style={{
                flex: 1,
                border: "1.5px solid #e5e7eb",
                borderRadius: "12px",
                padding: "9px 14px",
                fontSize: "14px",
                outline: "none",
                background: "#f9fafb",
                color: "#1f2937",
                transition: "border-color 0.2s",
              }}
              onFocus={e => (e.target.style.borderColor = "#2563eb")}
              onBlur={e => (e.target.style.borderColor = "#e5e7eb")}
            />
            <button
              onClick={send}
              disabled={loading || !input.trim()}
              style={{
                background: loading || !input.trim() ? "#93c5fd" : "#2563eb",
                border: "none",
                borderRadius: "12px",
                padding: "9px 16px",
                cursor: loading || !input.trim() ? "not-allowed" : "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                transition: "background 0.2s",
              }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <path d="M22 2L11 13" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M22 2L15 22L11 13L2 9L22 2Z" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
          </div>
        </div>
      )}

      <style>{`
        @keyframes bounce {
          0%, 80%, 100% { transform: translateY(0); }
          40% { transform: translateY(-6px); }
        }
      `}</style>
    </>
  );
}
