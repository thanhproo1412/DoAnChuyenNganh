// app/api/products/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { getConnection } from '@/lib/db'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const page = parseInt(searchParams.get('page') || '1')
  const limit = parseInt(searchParams.get('limit') || '20')
  const malh = searchParams.get('malh') || ''
  const minPrice = parseInt(searchParams.get('minPrice') || '0')
  const maxPrice = parseInt(searchParams.get('maxPrice') || '1000000000')
  const skip = (page - 1) * limit

  try {
    const pool = await getConnection()

    let query = `
      SELECT TOP (@limit) *
      FROM hanghoa
      WHERE price BETWEEN @minPrice AND @maxPrice
    `
    if (malh) query += ` AND malh=@malh`

    query += `
      AND mahang NOT IN (
        SELECT TOP (@skip) mahang
        FROM hanghoa
        WHERE price BETWEEN @minPrice AND @maxPrice ${malh ? 'AND malh=@malh' : ''}
        ORDER BY mahang
      )
      ORDER BY mahang
    `

    // Bỏ sql.Int, sql.NVarChar — để mssql tự suy luận kiểu từ giá trị JS
    const request = pool.request()
      .input('limit', limit)
      .input('skip', skip)
      .input('minPrice', minPrice)
      .input('maxPrice', maxPrice)

    if (malh) request.input('malh', malh)

    const result = await request.query(query)
    return NextResponse.json({ success: true, products: result.recordset })
  } catch (err: any) {
    console.error('GET /api/products error:', err)
    return NextResponse.json({ success: false, error: err.message }, { status: 500 })
  }
}