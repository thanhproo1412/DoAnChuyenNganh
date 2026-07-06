// src/app/api/auth/logIn/route.ts
import { NextResponse } from 'next/server'
import { getConnection } from '@/lib/db'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'

const JWT_SECRET = process.env.JWT_SECRET || 'secret123'

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null)

    // ===== VALIDATE INPUT =====
    if (!body || typeof body !== 'object') {
      return NextResponse.json(
        { success: false, message: 'Dữ liệu gửi lên không hợp lệ' },
        { status: 400 }
      )
    }

    const { email, password } = body

    // 1. Kiểm tra tồn tại
    if (!email || !password) {
      return NextResponse.json(
        { success: false, message: 'Vui lòng nhập đầy đủ tài khoản và mật khẩu' },
        { status: 400 }
      )
    }

    // 2. Kiểm tra đúng kiểu string (chặn payload giả mạo dạng object/array)
    if (typeof email !== 'string' || typeof password !== 'string') {
      return NextResponse.json(
        { success: false, message: 'Tài khoản hoặc mật khẩu không hợp lệ' },
        { status: 400 }
      )
    }

    // 3. Giới hạn độ dài hợp lý (chặn chuỗi bất thường)
    if (email.length > 100 || password.length > 100) {
      return NextResponse.json(
        { success: false, message: 'Tài khoản hoặc mật khẩu quá dài' },
        { status: 400 }
      )
    }

    const emailTrimmed = email.trim()
    const passwordTrimmed = password.trim()

    if (!emailTrimmed || !passwordTrimmed) {
      return NextResponse.json(
        { success: false, message: 'Tài khoản hoặc mật khẩu không được chỉ chứa khoảng trắng' },
        { status: 400 }
      )
    }
    // ===== KẾT THÚC VALIDATE =====

    console.log('[LOGIN] Payload:', { email: emailTrimmed })

    const pool = await getConnection()

    const result = await pool
      .request()
      .input('taikhoan', emailTrimmed)
      .query('SELECT TOP 1 * FROM dangnhap WHERE taikhoan = @taikhoan')

    if (result.recordset.length === 0) {
      return NextResponse.json({ success: false, message: 'Invalid email or password' }, { status: 401 })
    }

    const userFromDB = result.recordset[0]

    const storedPass: string = userFromDB.pass.trim()
    const isBcryptHash = /^\$2[aby]\$\d{2}\$/.test(storedPass)

    let isMatch = false
    if (isBcryptHash) {
      isMatch = await bcrypt.compare(passwordTrimmed, storedPass)
    } else {
      isMatch = passwordTrimmed === storedPass
    }

    console.log('[LOGIN] isBcryptHash:', isBcryptHash, '| isMatch:', isMatch)

    if (!isMatch) {
      return NextResponse.json({ success: false, message: 'Invalid email or password' }, { status: 401 })
    }

    const userData = {
      name: userFromDB.taikhoan,
      role: userFromDB.quyen,
      avatar: 'https://i.pinimg.com/originals/dc/9d/bc/dc9dbc07f3b08aea6381cd5e8eb0dd5b.png'
    }

    const token = jwt.sign(userData, JWT_SECRET, { expiresIn: '1h' })

    const res = NextResponse.json({ success: true, message: 'Login successful', user: userData, token })
    res.cookies.set('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      maxAge: 60 * 60,
      path: '/',
    })

    return res
  } catch (err: any) {
    console.error('[LOGIN] Error:', err.message)
    return NextResponse.json({ success: false, message: 'Server error: ' + err.message }, { status: 500 })
  }
}