import { NextResponse } from "next/server";
import { getConnection } from "@/lib/db";
import sql from "mssql";

// Danh sách tồn kho (dùng cho trang báo cáo tồn kho)
export async function GET() {
  try {
    const pool = await getConnection();
    const result = await pool.request().query(`
      SELECT h.mahang AS maSP,
             h.tenhang AS tenSP,
             ISNULL(t.tonkho, 0) AS soLuong,
             h.dvt
      FROM hanghoa h
      LEFT JOIN tonkho t ON t.mahang = h.mahang
      WHERE ISNULL(t.tonkho, 0) > 0
      ORDER BY h.mahang
    `);
    return NextResponse.json(result.recordset);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// Cập nhật tồn kho (tăng/giảm theo mã hàng)
export async function POST(req: Request) {
  try {
    const { productId, quantity, type } = await req.json();

    // Kiểm tra dữ liệu đầu vào
    if (!productId || !quantity || !type) {
      return NextResponse.json({ error: "Thiếu dữ liệu" }, { status: 400 });
    }

    if (type !== "IN" && type !== "OUT") {
      return NextResponse.json({ error: "Type không hợp lệ" }, { status: 400 });
    }

    if (typeof quantity !== "number" || quantity <= 0) {
      return NextResponse.json({ error: "Số lượng phải là số dương" }, { status: 400 });
    }

    const pool = await getConnection();
    const transaction = new sql.Transaction(pool);
    await transaction.begin();

    try {
      // Khóa dòng tồn kho lại trong lúc đọc + ghi (UPDLOCK, ROWLOCK) để tránh
      // race condition khi có nhiều request cùng cập nhật 1 mã hàng cùng lúc
      // (ví dụ 2 phiếu xuất cùng trừ kho một mặt hàng gần như đồng thời).
      const stockCheck = await new sql.Request(transaction)
        .input("id", sql.NVarChar, productId)
        .query(`
          SELECT tonkho FROM tonkho WITH (UPDLOCK, ROWLOCK)
          WHERE mahang = @id
        `);

      if (stockCheck.recordset.length === 0) {
        throw new Error(`Không tìm thấy mã hàng ${productId} trong bảng tồn kho`);
      }

      const currentStock = stockCheck.recordset[0].tonkho ?? 0;

      if (type === "OUT" && currentStock < quantity) {
        throw new Error(
          `Không đủ tồn kho cho mã hàng ${productId} (còn ${currentStock}, cần ${quantity})`
        );
      }

      const newStock = type === "IN" ? currentStock + quantity : currentStock - quantity;

      const updateReq = new sql.Request(transaction);
      updateReq.input("id", sql.NVarChar, productId);
      updateReq.input("newStock", sql.Int, newStock);

      const updateResult = await updateReq.query(`
        UPDATE tonkho SET tonkho = @newStock WHERE mahang = @id
      `);

      if (updateResult.rowsAffected[0] === 0) {
        throw new Error(`Cập nhật tồn kho thất bại cho mã hàng ${productId}`);
      }

      await transaction.commit();
      return NextResponse.json({
        message: "Cập nhật tồn kho thành công",
        mahang: productId,
        tonkho: newStock,
      });
    } catch (err) {
      await transaction.rollback();
      throw err;
    }
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
