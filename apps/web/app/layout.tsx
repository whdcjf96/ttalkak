import "./globals.css";
import type { ReactNode } from "react";

export const metadata = {
  title: "딸깍",
  description: "출시 전 자동 QA"
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
