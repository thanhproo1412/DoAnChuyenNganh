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

    // Lấy tổng tiền của phiếu — bỏ sql.NVarChar, để mssql tự suy luận kiểu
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

    const partnerCode = process.env.MOMO_PARTNER_CODE!;
    const accessKey = process.env.MOMO_ACCESS_KEY!;
    const secretKey = process.env.MOMO_SECRET_KEY!;
    const endpoint = process.env.MOMO_ENDPOINT!;
    const baseUrl = process.env.NGROK_URL || process.env.NEXT_PUBLIC_BASE_URL;

    const orderId = `${sophieuxuat}-${Date.now()}`;
    const requestId = orderId;
    const amount = Math.round(tongtien).toString();
    const orderInfo = `Thanh toan phieu xuat ${sophieuxuat}`;
    const redirectUrl = `${process.env.NEXT_PUBLIC_BASE_URL}/vat-tu/danh-sach?payment=return&sophieuxuat=${sophieuxuat}`;
    const ipnUrl = `${baseUrl}/api/payment/momo/ipn`;
    const requestType = "captureWallet";
    const extraData = "";

    const rawSignature =
      `accessKey=${accessKey}&amount=${amount}&extraData=${extraData}` +
      `&ipnUrl=${ipnUrl}&orderId=${orderId}&orderInfo=${orderInfo}` +
      `&partnerCode=${partnerCode}&redirectUrl=${redirectUrl}` +
      `&requestId=${requestId}&requestType=${requestType}`;

    const signature = crypto
      .createHmac("sha256", secretKey)
      .update(rawSignature)
      .digest("hex");

    const momoBody = {
      partnerCode,
      partnerName: "Cua hang Vat Tu",
      storeId: "VatTuStore",
      requestId,
      amount,
      orderId,
      orderInfo,
      redirectUrl,
      ipnUrl,
      lang: "vi",
      extraData,
      requestType,
      signature,
    };

    const momoRes = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(momoBody),
    });
    const momoJson = await momoRes.json();

    if (momoJson.resultCode !== 0) {
      return NextResponse.json(
        { error: `MoMo error: ${momoJson.message}`, detail: momoJson },
        { status: 400 }
      );
    }

    // Lưu bản ghi thanh toán — cũng bỏ kiểu tường minh
    await pool.request()
      .input("sophieuxuat", sophieuxuat)
      .input("sotien", tongtien)
      .input("momoOrderId", orderId)
      .input("momoRequestId", requestId)
      .query(`
        INSERT INTO thanhtoan (sophieuxuat, sotien, phuongthuc, trangthai, momoOrderId, momoRequestId)
        VALUES (@sophieuxuat, @sotien, 'momo', 'pending', @momoOrderId, @momoRequestId)
      `);

    return NextResponse.json({
      payUrl: momoJson.payUrl,
      qrCodeUrl: momoJson.qrCodeUrl,
      deeplink: momoJson.deeplink,
      orderId,
    });
  } catch (err: any) {
    console.error("MoMo create payment error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}