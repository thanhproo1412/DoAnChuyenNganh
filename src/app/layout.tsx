import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import { Providers } from './providers'
import { Box } from '@chakra-ui/react'
import ChatBot from "@/app/components/ChatBot"  // ← giữ dòng import này

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'Đồ án quản lí vật tư',
  description: 'Đồ án quản lí vật tư',
}

// Chỉ giữ MỘT export default duy nhất
export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <Providers>
          <Box minHeight={'1080px'}>
            {children}
          </Box>
        </Providers>
        <ChatBot />  {/* ← thêm vào đây, trước thẻ đóng </body> */}
      </body>
    </html>
  )
}