import './globals.css'
import type { ReactNode } from 'react'

export const metadata = {
  title: 'AI Agent Platform',
  description: 'MVP platform scaffolded with Next.js App Router',
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
