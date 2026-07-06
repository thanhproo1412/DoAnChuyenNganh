import { NextResponse } from "next/server";
import { getConnection } from "@/lib/db";
import sql from "mssql";
import crypto from "crypto";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      partnerCode, orderId, requestId, amount, orderInfo,
      orderType, transId, resultCode, message, payType,
      responseTime, extraData, signature,
    } = body;

    const accessKey = process.env.MOMO_ACCESS_KEY!;
    const secretKey = process.env.MOMO_SECRET_KEY!;

    // Xác minh chữ ký để chắc chắn request đến từ MoMo thật
    const rawSignature =
      `accessKey=${accessKey}&amount=${amount}&extraData=${extraData}` +
      `&message=${message}&orderId=${orderId}&orderInfo=${orderInfo}` +
      `&orderType=${orderType}&partnerCode=${partnerCode}&payType=${payType}` +
      `&requestId=${requestId}&responseTime=${responseTime}` +
      `&resultCode=${resultCode}&transId=${transId}`;

    const expectedSignature = crypto
      .createHmac("sha256", secretKey)
      .update(rawSignature)
      .digest("hex");

    if (expectedSignature !== signature) {
      console.error("MoMo IPN: chữ ký không khớp");
      return NextResponse.json({ message: "Invalid signature" }, { status: 400 });
    }

    const pool = await getConnection();
    const trangthai = resultCode === 0 ? "success" : "failed";

    await pool.request()
      .input("orderId", sql.NVarChar, orderId)
      .input("transId", sql.NVarChar, String(transId))
      .input("trangthai", sql.NVarChar, trangthai)
      .query(`
        UPDATE thanhtoan
        SET trangthai = @trangthai, momoTransId = @transId, ngaythanhtoan = GETDATE()
        WHERE momoOrderId = @orderId
      `);

    // MoMo yêu cầu phản hồi 204 No Content để xác nhận đã nhận IPN
    return new NextResponse(null, { status: 204 });
  } catch (err: any) {
    console.error("MoMo IPN error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}