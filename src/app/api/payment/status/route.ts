import { NextResponse } from "next/server";
import { getConnection } from "@/lib/db";
import sql from "mssql";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const sophieuxuat = searchParams.get("sophieuxuat");
    if (!sophieuxuat) {
      return NextResponse.json({ error: "Thiếu sophieuxuat" }, { status: 400 });
    }

    const pool = await getConnection();
    const result = await pool.request()
      .input("sophieuxuat", sql.NVarChar, sophieuxuat)
      .query(`
        SELECT TOP 1 trangthai, sotien, ngaythanhtoan
        FROM thanhtoan
        WHERE sophieuxuat = @sophieuxuat
        ORDER BY id DESC
      `);

    return NextResponse.json(result.recordset[0] || { trangthai: "chua_thanh_toan" });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}