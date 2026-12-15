# 아키텍처

## 현재 구현 (Phase 01)

Next.js App Router + React + strict TypeScript. 서버 컴포넌트 소개 화면은 정적인 설계 메타데이터를 읽는다. 엔진에는 `catalog.ts`만 존재하며 계산, 상태, RNG는 없다. Zustand/3D/Worker/AI/백엔드는 아직 없다.

```text
app/page.tsx ──> components/PossibilityAtlas.tsx (정적 SVG)
      └───────> engine/catalog.ts (고정 어휘/타입)

tests/unit ──> 메타데이터/플랫폼 독립 경계
tests/e2e  ──> 실제 Next 서버 / Chromium
```

`src/engine`은 ES 라이브러리만 제공하는 별도 tsconfig로 검사한다. UI/플랫폼 import는 Biome과 구조 검사로 차단한다. 전체 앱의 DOM 타입이 엔진 의존 문제를 가리지 않도록 분리한다.

## 목표 책임 (후속 Phase, 미구현)

| 책임              | 역할                                               |
| ----------------- | -------------------------------------------------- |
| Simulation Engine | 고정 tick 순서, 명령 수락, 하위 계산 조율          |
| Stat Engine       | 스탯 변화와 0~100 정규화                           |
| Resource Engine   | 생산/소비/성장/수입/지출과 수량 불변식             |
| Event Engine      | 상태 조건, 우선순위/가중치, cooldown, 유효 선택지  |
| Action Engine     | 타입별 검증/비용/결과, 복합 행동 원자성            |
| Trait Engine      | 장기 특성, 획득/제거, 상호작용                     |
| Condition Engine  | 상태 효과의 지속/해제/중복/상충                    |
| History Engine    | 선택/변화 기록, 인과관계 ID, Snapshot 참조         |
| Branch Engine     | 깊은 복사 Snapshot, fork/checkout/diff, 부모 관계  |
| AI Engine         | 구조화된 제안의 스키마 검증과 기본 콘텐츠 fallback |
| Rendering Engine  | WorldState 읽기 전용 시각화                        |

위 책임을 즉시 11개 빈 클래스로 만들지 않는다. 실제 구현이 생기는 단계에서 필요한 단위로 나눈다. 초기에는 Event Sourcing, 마이크로서비스, DB를 도입하지 않는다.

## 목표 데이터 흐름

```text
UI / 추후 Zustand
  → 직렬화 가능한 Command
  → 실행 어댑터 (추후 Web Worker)
  → Simulation / Action 사전 검증
  → 복제 상태에 원자적 계산
  → 새 WorldState + 실제 변화 + 원인 기록
  → UI 표시 / 렌더러 / 저장 어댑터
```

브라우저 타이머는 수행할 tick 수만 결정한다. 엔진은 wall clock, requestAnimationFrame, Date.now, Math.random에 의존하지 않는다. 배속은 tick 결과를 바꾸지 않는다. Worker 도입 시 command sequence와 state revision으로 오래된 응답과 중복 명령을 거른다. UI와 Worker가 각각 별도 권위 상태를 진행시키지 않는다.

## WorldState / 결정성 계획

Phase 02에서 직렬화 가능한 WorldState와 규칙 버전을 정의한다. 동일한 초기 상태, Seed, RNG 상태, rulesVersion, 명령 순서는 동일한 결과를 만들어야 한다. 이벤트 정렬, 효과 적용 순서, ID 생성, 반올림도 결정적이어야 한다.

Snapshot에는 적어도 다음 항목이 필요하다.

- schemaVersion, rulesVersion, world/timeline ID, 부모 timeline 및 fork 지점.
- 초기 Seed, RNG 내부 상태, 진행 tick, ID/명령 순번.
- 스탯/자원/시대, 정책, 내부 요소, 특성, 상태 효과와 만료 정보.
- 대기 중인 사건/선택, cooldown, 해결한 선택 ID, 지연 효과 큐.
- 역사와 인과관계 참조, 이후 결과에 영향을 주는 누적 정보.

중요 사건 직전 상태를 저장한다. fork는 Snapshot을 깊게 복사하여 원본과 자식 간 가변 참조를 공유하지 않는다. 저장 어댑터는 파싱/버전/수량/참조 무결성을 검증한 뒤에만 활성 상태를 교체한다. 저장과 복원은 Phase 07, 분기는 Phase 08에서 구현한다.

## AI 신뢰 경계

AI 어댑터 → 구조화 스키마 검증 → 허용 행동 타입/대상 검증 → 엔진 실행 조건 검증 → 엔진이 계산한 효과. AI 예상 수치는 권위 데이터가 아니다. 파싱 실패, timeout, 미지원 행동에서는 로컬 규칙 콘텐츠를 사용한다. 엔진 자체는 외부 API에 의존하지 않는다.

## 도구와 의존성

- Next/React: 현재 화면과 라우팅.
- TypeScript: strict, noUncheckedIndexedAccess, exactOptionalPropertyTypes.
- Biome: React/Next 권장 규칙 + any 금지 + engine import 제약. lint와 포맷을 담당한다.
- Vitest: Node 환경, 단위/구조 테스트. jsdom/React Testing Library는 아직 필요하지 않다.
- Playwright: build한 production 서버 및 별도 dev smoke.
- Vite는 Vitest의 테스트 도구이며 Next 앱 번들러를 대체하지 않는다.

라이브러리는 현재 사용한 것만 설치한다. 버전 선택과 대안은 [ADR 0001](adr/0001-phase-01-foundation.md)에 기록한다.
