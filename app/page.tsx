"use client";

import dynamic from "next/dynamic";

// 게임 전체가 클라이언트 상태(전투/런)에 의존하므로 SSR 없이 마운트한다.
const GameRoot = dynamic(() => import("@/components/GameRoot"), {
  ssr: false,
  loading: () => (
    <div className="flex min-h-[100svh] items-center justify-center bg-ink">
      <div className="font-arcade anim-blink text-[12px] text-neon">LOADING…</div>
    </div>
  ),
});

export default function Page() {
  return <GameRoot />;
}
