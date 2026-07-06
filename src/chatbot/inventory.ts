import { getConnection } from "@/lib/db";

// Tra cứu tồn kho theo tên hàng (tìm gần đúng, không cần gõ chính xác)
export async function getInventoryByName(materialName: string) {
  const pool = await getConnection();
  const result = await pool
    .request()
    // Dùng .input(name, value) - KHÔNG truyền type tường minh (sql.NVarChar)
    // để tránh lỗi "parameter.type.validate is not a function" xảy ra khi
    // Next.js dev mode hot-reload tạo ra bản module "mssql" mới, làm class
    // sql.NVarChar import ở đây không còn cùng "danh tính" với pool cũ
    // (đã được tạo từ lần biên dịch trước, lưu trong biến global).
    // Không truyền type, mssql sẽ tự suy luận NVarChar từ giá trị string.
    .input("name", `%${materialName}%`)
    .query(`
      SELECT 
        h.mahang,
        h.tenhang,
        h.dvt,
        h.price,
        ISNULL(t.tonkho, 0) AS soluong
      FROM dbo.hanghoa h
      LEFT JOIN dbo.tonkho t ON h.mahang = t.mahang
      WHERE h.tenhang LIKE @name
    `);

  return result.recordset;
}

// Lấy danh sách vật liệu sắp hết hàng (dưới ngưỡng)
export async function getLowStockItems(threshold: number = 10) {
  const pool = await getConnection();
  const result = await pool
    .request()
    .input("threshold", threshold)
    .query(`
      SELECT 
        h.mahang,
        h.tenhang,
        h.dvt,
        ISNULL(t.tonkho, 0) AS soluong
      FROM dbo.hanghoa h
      LEFT JOIN dbo.tonkho t ON h.mahang = t.mahang
      WHERE ISNULL(t.tonkho, 0) < @threshold
      ORDER BY soluong ASC
    `);

  return result.recordset;
}

// Lấy toàn bộ danh sách tồn kho (khi người dùng hỏi chung chung "kho có gì")
export async function getAllInventory() {
  const pool = await getConnection();
  const result = await pool.request().query(`
    SELECT 
      h.mahang,
      h.tenhang,
      h.dvt,
      ISNULL(t.tonkho, 0) AS soluong
    FROM dbo.hanghoa h
    LEFT JOIN dbo.tonkho t ON h.mahang = t.mahang
    ORDER BY h.tenhang ASC
  `);

  return result.recordset;
}