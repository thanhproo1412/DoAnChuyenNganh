import { NextResponse } from "next/server";
import { getConnection } from "@/lib/db";
import crypto from "crypto";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const appTransId = searchParams.get("appTransId");
    if (!appTransId) {
      return NextResponse.json({ error: "Thiếu appTransId" }, { status: 400 });
    }

    const appId = process.env.ZALOPAY_APP_ID!;
    const key1 = process.env.ZALOPAY_KEY1!;
    const endpoint = process.env.ZALOPAY_QUERY_ENDPOINT!;

    const rawData = `${appId}|${appTransId}|${key1}`;
    const mac = crypto.createHmac("sha256", key1).update(rawData).digest("hex");

    const zpRes = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ app_id: appId, app_trans_id: appTransId, mac }).toString(),
    });
    const zpJson = await zpRes.json();

    // return_code: 1 = thành công, 2 = thất bại, 3 = đang xử lý
    let trangthai = "pending";
    if (zpJson.return_code === 1) trangthai = "success";
    else if (zpJson.return_code === 2) trangthai = "failed";

    if (trangthai !== "pending") {
      const pool = await getConnection();
      await pool.request()
        .input("appTransId", appTransId)
        .input("trangthai", trangthai)
        .input("zpTransId", zpJson.zp_trans_id ? String(zpJson.zp_trans_id) : null)
        .query(`
          UPDATE thanhtoan
          SET trangthai = @trangthai, zpTransId = @zpTransId, ngaythanhtoan = GETDATE()
          WHERE zpAppTransId = @appTransId
        `);
    }

    return NextResponse.json({ trangthai, detail: zpJson });
  } catch (err: any) {
    console.error("ZaloPay query status error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}