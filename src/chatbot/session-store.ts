// Quản lý lịch sử chat theo sessionId (in-memory)
// Lưu ý: dữ liệu sẽ mất khi restart server. Muốn bền vững hơn,
// thay Map này bằng Redis hoặc bảng DB riêng.

const sessions = new Map<string, any[]>();

export function getHistory(sessionId: string): any[] {
  if (!sessions.has(sessionId)) {
    sessions.set(sessionId, []);
  }
  return sessions.get(sessionId)!;
}

export function clearHistory(sessionId: string): void {
  sessions.delete(sessionId);
}
