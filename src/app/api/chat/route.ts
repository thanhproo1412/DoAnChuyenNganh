import { NextRequest, NextResponse } from "next/server";
import { handleChatMessage } from "@/chatbot/chat-service";
import { clearHistory } from "@/chatbot/session-store";

export async function POST(req: NextRequest) {
  const { message, sessionId } = await req.json();

  if (!message || !sessionId) {
    return NextResponse.json({ error: "Thiếu dữ liệu" }, { status: 400 });
  }

  try {
    const reply = await handleChatMessage(message, sessionId);
    return NextResponse.json({ reply });
  } catch (err: any) {
    console.error("Chat error:", err.message);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const { sessionId } = await req.json();
  clearHistory(sessionId);
  return NextResponse.json({ ok: true });
}
