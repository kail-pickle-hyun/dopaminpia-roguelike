# 도파민피아: 룰브레이커 (DOPAMINPIA: Rulebreaker)

도트(Pixel Art) 덱빌딩 로그라이크 1차 프로토타입. Slay the Spire 스타일의 턴제 카드 전투 + 5층 미니 런.
지인 자캐(OC) 4인과 최종 보스 **Mystery**가 등장한다.

- 라이브: https://dopaminpia-roguelike.netlify.app
- 스택: Next.js 15 (App Router) · TypeScript · Tailwind CSS · Web Audio API
- 반응형(모바일/데스크톱), 픽셀 아트 `image-rendering: pixelated`

## 플레이

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # 프로덕션 빌드
npm test         # 엔진 검증 (node:test + tsx)
npm run simulate # 밸런스 시뮬레이션 (무작위 플레이 승률)
```

## 캐릭터 · 기믹

| 캐릭터 | 고유 자원 | 시작 유물 | 핵심 |
|---|---|---|---|
| **MK** (화이트 아바타) | 코어 게이지 0~100 | 창작자의 코어 | 공격마다 코어 +6, 턴 종료 시 남은 에너지 1당 +18. 100에서 2턴간 **타이탄 TV맨** 각성(공격·방어 +4, 피해 반사 6) |
| **평범한 인간** | 직전 무기 태그 | 차원 장갑 | 직전과 다른 무기 태그(렌스/샷건/카타나/대검) 연계 시 순환 +1·피해 +3, 3순환마다 에너지 +1 또는 드로우 +1 |
| **에딧비** | 중독 스택 | 스팅어 클로 | 적 턴 시작에 중독만큼 방어 무시 피해 후 1 감소. 10스택 이상 '달콤한 독' +20%. 3번째 타격마다 중독 +2 |
| **푸딩** | 도파민 + 투자 판정 | Medici 후원 계약서 | 투자 기본 성공 25%(성공 시 효과 2배·골드, 실패 시 도파민 +2). 체력 50% 이하에서 피해·방어 1.5배 |

## 보스: Mystery (규칙파괴자)

매 플레이어 턴 시작마다 **Rule Maker**가 규칙 1개를 비튼다. 상단 배너로 표시된다.

- 홀수/짝수 코스트 카드 비용 +1
- 이번 턴 방어도 50% 감소
- 카드 3장 사용 시 강제 턴 종료
- 드로우 -1 / 에너지 -1
- 내 공격 피해 -25%
- 부여하는 중독 절반

## 5층 미니 런

1. 폐허 입구 — 전투
2. 중계 부스 — 전투 또는 이벤트(**오사** 중계 버프 / **단심이** 카드 삭제·강화)
3. **3월토끼의 상점** — 카드·유물·회복
4. 결투장 — 엘리트 **야망**
5. 왕좌 — 최종 보스 **Mystery**

## 구조

```
app/                 Next.js App Router (page, layout, globals.css)
src/game/            순수 게임 로직 (types, cards, characters, enemies, rules, engine, run, audio)
src/components/      화면 컴포넌트 (타이틀·캐릭터 선택·맵·전투·보상·상점·이벤트·결과)
public/sprites/      도트 스프라이트 (배경 투명 PNG) + 전투 배경
tests/               엔진 단위 테스트 20건
scripts/simulate.ts  밸런스 시뮬레이터
```

## 검증

- `npm run build` 통과
- `npm test` — 20/20 통과 (무기 순환, MK 각성·반사, 중독 틱·달콤한 독, 푸딩 투자·폭주, Mystery 규칙, 덱 재순환)
- `npm run simulate` — 40회 런 × 4캐릭터 승률 측정

## 스프라이트

지인 자캐 시트를 참조해 생성한 팬메이드 2차 창작물. 원본 캐릭터 권리는 각 원작자에게 있다.
