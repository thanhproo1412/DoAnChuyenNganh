import { NextResponse } from "next/server";
import { getConnection } from "@/lib/db";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const tuNgay = searchParams.get("tuNgay"); // yyyy-MM-dd hoặc null
    const denNgay = searchParams.get("denNgay"); // yyyy-MM-dd hoặc null

    const pool = await getConnection();
    const request = pool.request();

    // Bỏ kiểu tường minh (sql.NVarChar...) để tránh lỗi dual-package validate
    request.input("tuNgay", tuNgay || null);
    request.input("denNgay", denNgay || null);

    const result = await request.query(`
      SELECT
        x.mahang,
        h.tenhang,
        SUM(x.soluongxuat) AS quantity,
        SUM(ISNULL(x.thanhtien, 0)) AS revenue
      FROM xuat x
      LEFT JOIN hanghoa h ON h.mahang = x.mahang
      WHERE (@tuNgay IS NULL OR x.ngayxuat >= @tuNgay)
        AND (@denNgay IS NULL OR x.ngayxuat <= @denNgay)
      GROUP BY x.mahang, h.tenhang
      ORDER BY revenue DESC
    `);

    return NextResponse.json(result.recordset);
  } catch (err: any) {
    console.error("GET /api/baocao error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}