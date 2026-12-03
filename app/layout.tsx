import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://dopaminpia-roguelike.netlify.app"),
  title: "도파민피아: 룰브레이커 — 도트 덱빌딩 로그라이크",
  description:
    "지인 자캐 4인으로 도는 도트 덱빌딩 로그라이크. 코어 각성, 무기 순환, 중독, 무지성 투자 — 그리고 규칙을 비트는 최종 보스 Mystery.",
  openGraph: {
    title: "도파민피아: 룰브레이커",
    description: "도트 덱빌딩 로그라이크 1차 프로토타입",
    images: ["/sprites/battle_bg.jpg"],
  },
};

export const viewport: Viewport = {
  themeColor: "#0b0c14",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
