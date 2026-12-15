import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PROJECT BUTTERFLY — 하나의 선택, 무수한 세계.",
  description: "작은 섬에서 문명을 키우고, 해마다 달라지는 세계의 사건에 직접 대응해 보세요.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
