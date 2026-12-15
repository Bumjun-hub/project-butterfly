import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PROJECT BUTTERFLY — 하나의 선택, 무수한 세계.",
  description:
    "선택이 역사가 되고, 역사가 새로운 세계로 갈라지는 문명 시뮬레이션. PROJECT BUTTERFLY는 현재 개발 중입니다.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
