import { getInventoryByName, getLowStockItems, getAllInventory } from "./inventory";

// Định nghĩa các "công cụ" AI có thể gọi để lấy dữ liệu thật từ DB
export const tools = [
  {
    type: "function" as const,
    function: {
      name: "getInventoryByName",
      description:
        "Tra cứu số lượng tồn kho của một hoặc nhiều loại vật liệu xây dựng theo tên gần đúng (không cần gõ chính xác). Dùng khi người dùng hỏi về một loại vật liệu cụ thể, ví dụ: xi măng, gạch, cát, sắt, công tắc...",
      parameters: {
        type: "object",
        properties: {
          materialName: {
            type: "string",
            description: "Tên hoặc một phần tên vật liệu cần tra cứu, ví dụ: 'xi măng', 'công tắc đôi'",
          },
        },
        required: ["materialName"],
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "getLowStockItems",
      description:
        "Lấy danh sách các vật liệu sắp hết hàng (tồn kho dưới một ngưỡng nhất định). Dùng khi người dùng hỏi 'vật liệu nào sắp hết', 'cần nhập thêm gì'...",
      parameters: {
        type: "object",
        properties: {
          threshold: {
            type: "number",
            description: "Ngưỡng số lượng được coi là sắp hết, mặc định là 10",
          },
        },
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "getAllInventory",
      description:
        "Lấy toàn bộ danh sách tồn kho hiện có. Dùng khi người dùng hỏi chung chung 'trong kho có những gì', 'danh sách vật liệu', 'vật liệu nào còn hàng'...",
      parameters: {
        type: "object",
        properties: {},
      },
    },
  },
];

// Thực thi tool theo tên, có bắt lỗi để không làm crash toàn bộ luồng chat
export async function executeTool(name: string, args: any) {
  try {
    switch (name) {
      case "getInventoryByName":
        return await getInventoryByName(args.materialName);
      case "getLowStockItems":
        return await getLowStockItems(args.threshold ?? 10);
      case "getAllInventory":
        return await getAllInventory();
      default:
        return { error: "Không tìm thấy công cụ phù hợp" };
    }
  } catch (err: any) {
    console.error(`Lỗi khi thực thi tool "${name}":`, err.message);
    return { error: "Lỗi khi truy vấn dữ liệu, vui lòng thử lại" };
  }
}
