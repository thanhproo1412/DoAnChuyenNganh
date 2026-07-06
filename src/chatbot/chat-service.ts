import { groq, GROQ_MODEL } from "./groq-client";
import { SYSTEM_PROMPT } from "./system-prompt";
import { tools, executeTool } from "./tools";
import { getHistory } from "./session-store";

// Hàm chính xử lý 1 lượt chat - dùng trong route.ts
export async function handleChatMessage(message: string, sessionId: string): Promise<string> {
  const history = getHistory(sessionId);
  history.push({ role: "user", content: message });

  const messages: any[] = [
    { role: "system", content: SYSTEM_PROMPT },
    ...history,
  ];

  // Lần gọi đầu - AI quyết định có cần dùng tool không
  let response;
  try {
    response = await groq.chat.completions.create({
      model: GROQ_MODEL,
      messages,
      tools,
      tool_choice: "auto",
      temperature: 0,
    });
  } catch (err: any) {
    console.error("Lần 1 lỗi tool call, thử lại với model dự phòng:", err.message);
    try {
      // Thử lại bằng model nhỏ hơn, thường ổn định hơn với tool calling
      response = await groq.chat.completions.create({
        model: "llama-3.1-8b-instant",
        messages,
        tools,
        tool_choice: "auto",
        temperature: 0,
      });
    } catch (err2: any) {
      console.error("Lần 2 cũng lỗi, trả lời không dùng tool:", err2.message);
      response = await groq.chat.completions.create({
        model: GROQ_MODEL,
        messages,
      });
    }
  }

  let choice = response.choices[0];

  // Nếu AI cần tra cứu dữ liệu thật
  if (choice.message.tool_calls && choice.message.tool_calls.length > 0) {
    messages.push(choice.message);

    for (const toolCall of choice.message.tool_calls) {
      let result: any;
      try {
        const args = JSON.parse(toolCall.function.arguments || "{}");
        result = await executeTool(toolCall.function.name, args);
      } catch (parseErr: any) {
        console.error("Lỗi parse tool call:", toolCall.function.arguments, parseErr.message);
        result = { error: "Không thể xử lý yêu cầu này, vui lòng hỏi rõ tên vật liệu cụ thể" };
      }

      messages.push({
        role: "tool",
        tool_call_id: toolCall.id,
        content: JSON.stringify(result),
      });
    }

    // Gọi lại AI để tổng hợp kết quả thành câu trả lời tự nhiên
    response = await groq.chat.completions.create({
      model: GROQ_MODEL,
      messages,
    });
    choice = response.choices[0];
  }

  const reply = choice.message.content ?? "Không có phản hồi.";
  history.push({ role: "assistant", content: reply });

  return reply;
}
