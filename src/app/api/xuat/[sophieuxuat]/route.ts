import { NextResponse } from "next/server";
import { getConnection, sql } from "@/lib/db";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ sophieuxuat: string }> }
) {
  try {
    const { sophieuxuat } = await params;

    const pool = await getConnection();

    const result = await pool
      .request()
      .input("sophieuxuat", sophieuxuat)
      .query(`
        SELECT x.mahang, h.tenhang, x.soluongxuat, x.dongia,
               x.thanhtien, x.dvt, x.ghichu
        FROM xuat x
        LEFT JOIN hanghoa h ON h.mahang = x.mahang
        WHERE x.sophieuxuat = @sophieuxuat
      `);

    return NextResponse.json(result.recordset);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}