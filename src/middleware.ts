import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const token = request.cookies.get('token')?.value;

  if (!token) {
    const loginUrl = new URL('/logIn', request.url);
    // Lưu lại trang định vào để sau khi login xong có thể redirect ngược lại (tuỳ chọn)
    loginUrl.searchParams.set('redirect', request.nextUrl.pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

// Chỉ áp dụng middleware cho các trang cần bảo vệ
export const config = {
  matcher: [
    '/don-hang/:path*',
    '/bao-cao/:path*',
    '/vat-tu/:path*',
  ],
};