import { NextResponse } from "next/server";
import { getConnection } from "@/lib/db";
import sql from "mssql";

// Danh sách phiếu xuất (gộp nhóm theo sophieuxuat) + trạng thái thanh toán ưu tiên "success"
export async function GET() {
  try {
    const pool = await getConnection();
    const result = await pool.request().query(`
      ;WITH PhieuHeader AS (
        SELECT sophieuxuat,
               MIN(ngayxuat) AS ngayxuat,
               MIN(manv) AS manv,
               MIN(makh) AS makh,
               SUM(ISNULL(thanhtien,0)) AS tongtien,
               COUNT(*) AS somathang
        FROM xuat
        GROUP BY sophieuxuat
      )
      SELECT h.sophieuxuat, h.ngayxuat, h.manv, nv.tennv, h.makh, kh.tenkh, h.tongtien, h.somathang,
             tt.trangthai AS trangthaiThanhToan, tt.phuongthuc AS phuongThucThanhToan
      FROM PhieuHeader h
      LEFT JOIN nhanvien nv ON nv.manv = h.manv
      LEFT JOIN khachhang kh ON kh.makh = h.makh
      OUTER APPLY (
        SELECT TOP 1 trangthai, phuongthuc
        FROM thanhtoan t
        WHERE t.sophieuxuat = h.sophieuxuat
        ORDER BY CASE WHEN t.trangthai = 'success' THEN 0 ELSE 1 END, t.id DESC
      ) tt
      ORDER BY h.sophieuxuat DESC
    `);
    return NextResponse.json(result.recordset);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// Tạo phiếu xuất mới (nhiều mặt hàng cùng lúc, có kiểm tra & trừ tồn kho)
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { manv, makh, ngayxuat, ghichu, items } = body;

    if (!manv || !makh || !items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { error: "Thiếu nhân viên, khách hàng, hoặc danh sách mặt hàng" },
        { status: 400 }
      );
    }

    const pool = await getConnection();

    const transaction = new sql.Transaction(pool);
    await transaction.begin();

    try {
      // Sinh mã sophieuxuat BÊN TRONG transaction, dùng UPDLOCK + HOLDLOCK để khóa
      // bảng lại trong lúc tính mã. Nếu có 2 request tạo phiếu cùng lúc, request thứ 2
      // sẽ phải đợi request thứ 1 commit xong mới được đọc MAX tiếp theo,
      // nhờ đó không bao giờ sinh ra 2 mã trùng nhau (tránh lỗi PRIMARY KEY violation).
      const maxResult = await new sql.Request(transaction).query(`
        SELECT MAX(CAST(SUBSTRING(sophieuxuat, 3, 10) AS INT)) AS maxNum
        FROM xuat WITH (UPDLOCK, HOLDLOCK)
        WHERE sophieuxuat LIKE 'PX%' AND ISNUMERIC(SUBSTRING(sophieuxuat, 3, 10)) = 1
      `);
      const nextNum = (maxResult.recordset[0].maxNum || 0) + 1;
      const sophieuxuat = "PX" + String(nextNum).padStart(4, "0");

      for (const item of items) {
        const { mahang, soluongxuat, dongia } = item;
        if (!mahang || !soluongxuat || soluongxuat <= 0) {
          throw new Error(`Dữ liệu mặt hàng không hợp lệ: ${mahang}`);
        }

        const stockCheck = await new sql.Request(transaction)
          .input("mahang", sql.NVarChar, mahang)
          .query(`SELECT tonkho FROM tonkho WHERE mahang = @mahang`);

        const currentStock = stockCheck.recordset[0]?.tonkho ?? 0;
        if (currentStock < soluongxuat) {
          throw new Error(`Không đủ tồn kho cho mã hàng ${mahang} (còn ${currentStock})`);
        }

        const hangReq = await new sql.Request(transaction)
          .input("mahang", sql.NVarChar, mahang)
          .query(`SELECT dvt, price FROM hanghoa WHERE mahang = @mahang`);

        const dvt = hangReq.recordset[0]?.dvt ?? null;
        const finalDonGia = dongia ?? hangReq.recordset[0]?.price ?? 0;
        const thanhtien = soluongxuat * finalDonGia;

        const insertReq = new sql.Request(transaction);
        insertReq.input("sophieuxuat", sql.NVarChar, sophieuxuat);
        insertReq.input("mahang", sql.NVarChar, mahang);
        insertReq.input("makh", sql.NVarChar, makh);
        insertReq.input("manv", sql.NVarChar, manv);
        insertReq.input("soluongxuat", sql.Int, soluongxuat);
        insertReq.input("dongia", sql.Float, finalDonGia);
        insertReq.input("thanhtien", sql.Float, thanhtien);
        insertReq.input("dvt", sql.NVarChar, dvt);
        insertReq.input("ngayxuat", sql.Date, ngayxuat ? new Date(ngayxuat) : new Date());
        insertReq.input("ghichu", sql.NVarChar, ghichu || null);

        await insertReq.query(`
          INSERT INTO xuat (sophieuxuat, mahang, makh, manv, soluongxuat, dongia, thanhtien, dvt, ngayxuat, ghichu)
          VALUES (@sophieuxuat, @mahang, @makh, @manv, @soluongxuat, @dongia, @thanhtien, @dvt, @ngayxuat, @ghichu)
        `);

        await new sql.Request(transaction)
          .input("mahang", sql.NVarChar, mahang)
          .input("soluongxuat", sql.Int, soluongxuat)
          .query(`UPDATE tonkho SET tonkho = tonkho - @soluongxuat WHERE mahang = @mahang`);
      }

      await transaction.commit();
      return NextResponse.json({ message: "Tạo phiếu xuất thành công", sophieuxuat });
    } catch (err) {
      await transaction.rollback();
      throw err;
    }
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}