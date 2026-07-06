import { NextResponse } from "next/server";
import { getConnection } from "@/lib/db";
import crypto from "crypto";

export async function POST(req: Request) {
  try {
    const { sophieuxuat } = await req.json();
    if (!sophieuxuat) {
      return NextResponse.json({ error: "Thiếu số phiếu xuất" }, { status: 400 });
    }

    const pool = await getConnection();

    const phieuRes = await pool.request()
      .input("sophieuxuat", sophieuxuat)
      .query(`
        SELECT SUM(ISNULL(thanhtien,0)) AS tongtien
        FROM xuat WHERE sophieuxuat = @sophieuxuat
      `);

    const tongtien = phieuRes.recordset[0]?.tongtien;
    if (!tongtien || tongtien <= 0) {
      return NextResponse.json({ error: "Phiếu xuất không hợp lệ hoặc tổng tiền = 0" }, { status: 400 });
    }

    const appId = process.env.ZALOPAY_APP_ID!;
    const key1 = process.env.ZALOPAY_KEY1!;
    const endpoint = process.env.ZALOPAY_CREATE_ENDPOINT!;

    // app_trans_id bắt buộc đúng định dạng yyMMdd_xxxx
    const now = new Date();
    const yy = String(now.getFullYear()).slice(-2);
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const dd = String(now.getDate()).padStart(2, "0");
    const randomId = Math.floor(Math.random() * 1000000);
    const appTransId = `${yy}${mm}${dd}_${sophieuxuat}_${randomId}`;

    const amount = Math.round(tongtien);
    const embedData = JSON.stringify({});
    const item = JSON.stringify([{ itemname: `Phieu xuat ${sophieuxuat}`, itemquantity: 1, itemprice: amount }]);

    const order = {
      app_id: Number(appId),
      app_trans_id: appTransId,
      app_user: "khachhang",
      app_time: Date.now(),
      embed_data: embedData,
      item,
      amount,
      description: `Thanh toan phieu xuat ${sophieuxuat}`,
      bank_code: "zalopayapp",
    };

    // Chữ ký: app_id|app_trans_id|app_user|amount|app_time|embed_data|item
    const rawData =
      `${order.app_id}|${order.app_trans_id}|${order.app_user}|${order.amount}|${order.app_time}|${order.embed_data}|${order.item}`;

    const mac = crypto.createHmac("sha256", key1).update(rawData).digest("hex");

    const zpRes = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ ...order, item: order.item, embed_data: order.embed_data, mac } as any).toString(),
    });
    const zpJson = await zpRes.json();

    if (zpJson.return_code !== 1) {
      return NextResponse.json(
        { error: `ZaloPay error: ${zpJson.return_message}`, detail: zpJson },
        { status: 400 }
      );
    }

    await pool.request()
      .input("sophieuxuat", sophieuxuat)
      .input("sotien", tongtien)
      .input("zpAppTransId", appTransId)
      .query(`
        INSERT INTO thanhtoan (sophieuxuat, sotien, phuongthuc, trangthai, zpAppTransId)
        VALUES (@sophieuxuat, @sotien, 'zalopay', 'pending', @zpAppTransId)
      `);

    return NextResponse.json({
      orderUrl: zpJson.order_url,
      qrCode: zpJson.qr_code,
      appTransId,
    });
  } catch (err: any) {
    console.error("ZaloPay create order error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}