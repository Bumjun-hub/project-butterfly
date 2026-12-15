# 아키텍처

## 현재 구현 (Phase 10)

브라우저와 터미널이 같은 TypeScript 엔진을 사용한다. 게임 화면의 Zustand 저장소가 명령을 전달하고 결과를 보관한다. 지도는 현재 세계를 읽어 Three.js로 그린다. Worker/AI/백엔드는 아직 없다.

```text
app/about/page.tsx ──> components/PossibilityAtlas.tsx (정적 SVG)
app/page.tsx ──> features/world/Game.tsx + Panel.tsx
                  ├── Archive.tsx (연대기, localStorage, JSON 파일)
                  ├── Worlds.tsx (평행세계 목록, 두 세계 비교와 전환)
                  ├── session.ts (Zustand) ──> engine/index.ts
                  ├── rendering/landscape.ts → diorama.ts → terrain.ts, village.ts, geometry.ts
                  └── rendering/island.ts (Canvas 2D 대체 지도)

scripts/simulate.ts ──> engine/index.ts
                         ├── world.ts       정착지 생성과 초기값
                         ├── random.ts      난수 상태 전이
                         ├── rules.ts       수치 설정, 시대별 한도와 승급 조건
                         ├── resources.ts   식량·인구·재정과 연간 결산
                         ├── stats.ts       연초 스탯과 수지에 따른 6개 스탯 갱신
                         ├── event-catalog.ts  사건 조건과 선택지 정의
                         ├── events.ts      발생·만료·미리보기와 선택 검증
                         ├── consequences.ts  지연 효과 예약, 판정과 후속 사건 연결
                         ├── causality.ts   연대기에서 원인 그래프와 경로 계산
                         ├── actions.ts     행동별 비용과 효과, 복합 행동 계산
                         ├── civilization.ts  특성·상태 정의, 만료·상충, 수치 보정
                         ├── simulation.ts  명령 검증과 고정 tick
                         ├── history.ts     한 해별 기록과 사건 직전 복원
                         ├── branches.ts    분기, 부모 추적, 전환과 차이 계산
                         └── save.ts        저장 형식과 재현 검증

tests/unit ──> 엔진 재현성, 입력 검증, 메타데이터, 플랫폼 독립 경계
tests/e2e  ──> 실제 Next 서버 / Chromium
```

`src/engine`은 ES 라이브러리만 제공하는 별도 tsconfig로 검사한다. UI/플랫폼 import는 Biome과 구조 검사로 차단한다. 전체 앱의 DOM 타입이 엔진 의존 문제를 가리지 않도록 분리한다.

## 연간 처리 순서

매년 `nextTick`이 날씨를 한 번 뽑아 자원과 스탯 양쪽에 전달한다. `settleResources`는 연초 인구·영토·스탯으로 수확과 소비, 인구 증감, 세입과 지출을 정산한다. `updateStats`는 같은 연초 스탯과 결산을 읽고 6개 스탯을 동시에 갱신한다. `nextAge`는 연말 상태로 승급을 판정한다. 다음 해에 새 시대의 기반 시설이 적용된다.

`scheduleEvent`는 승급 판정 후 연말 사건을 최대 하나 선택한다. `getPendingEvent`는 실행 가능한 선택지의 예상 효과를 계산한다. `CHOOSE`는 발생 ID를 확인한 뒤 같은 실행기로 선택을 재검증한다. 성공 시에만 계산한 스탯과 자원을 적용한다.

연초의 `modifiers`를 자원과 스탯 계산에 함께 전달한다. 연말에는 `refreshEffects`가 기간 만료와 조건 변화를 처리한 뒤 사건을 평가한다. 미리보기와 선택 모두 복합 행동 성공 후 `afterChoice`에서 새 특성과 효과를 계산한다.

`executeCommand`는 진행 시 마지막 해의 `AnnualBalance`와 진행 구간 전체의 `impacts`, 선택 시 `Resolution`을 반환한다. 세계에 결산과 선택 이력을 누적하지 않는다. 규칙은 버전 5, 세계 구조는 버전 4, 명령은 버전 1이다. [연간 결산](adr/0003-annual-settlement.md), [사건 처리](adr/0004-year-end-events.md), [효과 처리](adr/0005-civilization-effects.md), [수식](GAME_RULES.md)을 참고한다.

`WorldState.consequences`는 예약과 후속 사건 후보를 담는다. `settleConsequences`가 스탯 갱신 후, 효과 갱신과 승급 전에 실행된다. `record`가 원인 ID와 결과를 남기고 `causeGraph`가 현재 세계의 기록으로 연결을 계산한다. 분기 비교는 지연 효과 결과와 사건의 원인도 비교한다. 규칙 4의 저장은 이전 결정만 표시해 소급 예약을 막고 전체 기록을 재현한다. [설계 근거](adr/0010-delayed-consequences.md)를 참고한다.

## 엔진의 책임과 확장 계획

| 책임              | 역할                                                             |
| ----------------- | ---------------------------------------------------------------- |
| Simulation Engine | 고정 tick과 명령 처리를 구현했다. 하위 계산은 단계별로 추가한다. |
| Stat Engine       | 스탯 변화와 0~100 정규화                                         |
| Resource Engine   | 생산/소비/성장/수입/지출과 수량 불변식                           |
| Event Engine      | 상태 조건, 우선순위/가중치, cooldown, 유효 선택지                |
| Action Engine     | 타입별 검증/비용/결과, 복합 행동 원자성                          |
| Trait Engine      | 장기 특성, 획득/제거, 상호작용                                   |
| Condition Engine  | 상태 효과의 지속/해제/중복/상충                                  |
| History Engine    | 선택/변화 기록, 인과관계 ID, Snapshot 참조                       |
| Branch Engine     | 깊은 복사 Snapshot, fork/checkout/diff, 부모 관계                |
| AI Engine         | 구조화된 제안의 스키마 검증과 기본 콘텐츠 fallback               |
| Rendering Engine  | WorldState 읽기 전용 시각화                                      |

위 책임을 즉시 11개 빈 클래스로 만들지 않는다. 실제 구현이 생기는 단계에서 필요한 단위로 나눈다. 초기에는 Event Sourcing, 마이크로서비스, DB를 도입하지 않는다.

## 목표 데이터 흐름

```text
UI / 화면별 Zustand
  → 직렬화 가능한 Command
  → 실행 어댑터 (추후 Web Worker)
  → Simulation / Action 사전 검증
  → 복제 상태에 원자적 계산
  → 새 WorldState + 실제 변화 + 원인 기록
  → UI 표시 / 렌더러 / 저장 어댑터
```

수동 진행 `advance()`와 브라우저 타이머는 활성 세계의 경과 월을 한 달씩 늘린다. 12월에서 1월로 넘어갈 때 연간 결산을 한 번 실행한다. `advance("year")`는 현재 월을 유지하며 1년을 넘긴다. 타이머가 시작할 때의 세계 참조와 월이 일치할 때만 자동 진행한다. 엔진은 wall clock, requestAnimationFrame, Date.now, Math.random에 의존하지 않는다. 배속은 tick 결과를 바꾸지 않는다.

브라우저에서 `CHOOSE` 기록이 성공하면 세계 상태와 선택 기록을 갱신하면서 사건 창을 닫고 자동 재생을 시작한다. 재생 타이머가 기존 배속에 따라 다음 달을 처리한다. `DecisionNotice`의 6초 타이머는 결과 요약만 접으며 게임 시간을 진행하지 않는다.

1~11월에 사건을 넘기면 `SKIP_EVENT`가 사건 ID를 확인하고 연도와 난수를 유지한 채 선택 기회를 종료한다. 저장을 검증할 때는 연대기의 `manual: true`가 있는 건너뛰기만 별도 명령으로 재현한다. 12월에 넘긴 사건과 기존 저장의 자동 만료는 연간 진행 명령에서 함께 처리한다.

단일 세계와 각 분기에 선택적 `month`를 저장한다. 1월에는 필드를 생략하고 2~12월은 정수 1~11로 기록한다. 연간 기록과 난수는 기존 방식으로 검증하며 월은 정수 범위를 확인한다. 연말 사건 스냅샷으로 돌아갈 때는 결산을 마친 직후인 1월부터 다시 시작한다.

## 현재 WorldState와 결정성

`WorldState`는 형식·규칙 버전, 시드, 날씨와 사건의 난수 상태, tick, revision, 이름, 시대, 6개 스탯, 4개 자원, 날씨, 대기 사건 ID와 사건별 마지막 발생 연도, 특성과 상태 효과를 담는다. 함수나 시계, 전역 난수 상태가 없다. 생성과 명령 성공 시 스탯·자원·발생 연도·특성·효과 객체를 각각 분리한다.

`step`은 현재 revision에서 1틱을 진행한다. `executeCommand`는 버전과 상태, 명령의 예상 revision과 입력 범위를 검사한 뒤 동일한 전이를 요청한 횟수만큼 적용한다. 실패 결과에는 오류 코드만 담긴다. 이름 변경은 revision만 한 번 올리고 시간과 난수를 보존한다. 이 설계는 한 세계에 전달된 명령의 순서를 검사한다. 여러 세계의 식별과 Worker 응답 구분은 후속 작업이다.

같은 상태에서 중간 개입 없이 100틱을 한 번에 실행하거나 10틱씩 열 번 실행해도 같은 결과가 나온다. 선택을 포함할 때는 선택 연도와 명령 순서도 같아야 한다. [기본 난수 규칙](adr/0002-deterministic-ticks.md)에 [사건 전용 난수열](adr/0004-year-end-events.md)을 추가했다.

## 연대기와 저장

`Timeline`은 현재 세계, 마지막 연간 결산과 선택 결과, 역사 목록을 보관한다. 기록마다 tick과 명령 순번을 붙인다. 브라우저의 한 해 진행과 다음 사건 탐색은 모두 `record`를 통과한다. 터미널의 일괄 명령은 전체 연대기를 만들지 않는다.

사건 기록은 연말 결산과 승급·효과 처리가 끝난 뒤 사건을 추첨하기 직전의 `WorldState`와 결산을 포함한다. 시드, 두 난수 상태, 재발 제한, 특성과 효과 만료 연도까지 보존한다. `rewind`는 차례대로 쌓인 기록을 해당 사건까지 깊게 복사하고 추첨만 한 번 재현한다. 발생 ID가 일치하면 이전 결정과 함께 해당 사건을 다시 제시한다.

저장 형식 1은 단일 세계를 담는다. 파일 안에서 `worldId`는 시드, `timelineId`는 `root`, `parent`와 `fork`는 null이다. 현재 세계에는 대기 중인 사건도 담는다. `decodeSave`는 파일·세계·규칙 버전과 한도를 검사하고 시드부터 이름 변경과 선택을 재실행한다. 입력의 기록과 현재 상태가 재계산 결과와 모두 일치할 때만 세션을 교체한다. 슬롯과 파일은 사용자가 저장할 때만 갱신한다. [결정 근거와 제약](adr/0007-history-saves.md)을 참고한다.

## 평행세계

`Branch`는 `Timeline`에 생성 순서 ID와 분기 정보를 붙인다. `Multiverse`는 활성 분기와 비활성 분기 목록을 가진다. 각 분기의 현재 상태는 한 곳에만 둔다. `fork`는 사건까지의 기록을 깊게 복사하고 원본을 비활성 목록에 보관한다. `checkout`은 활성 분기를 교체하고 새 세계 객체를 반환해 전환 전에 발행한 타이머와 선택을 무효화한다.

`diff`는 두 세계의 최종 지표와 자원 차이, 공통·고유 특성을 계산한다. 각 세계 안에서 사건 ID로 결정·미개입을 연결한 다음 연도별로 비교한다. 같은 ID의 사건이라도 서로 다른 분기에서 다른 결정을 내릴 수 있다. 두 세계의 현재 연도가 다르면 화면에 그 차이를 알린다.

저장 형식 2는 전체 분기 목록과 활성 ID를 담는다. 각 분기를 시드부터 재현하고 앞서 검증한 부모와 분기 사건까지의 공통 기록을 대조한다. 파일에 순환·누락·불일치가 있으면 어떤 분기도 교체하지 않는다. 단일 세계는 형식 1을 유지한다. [평행세계 설계](adr/0008-parallel-worlds.md)를 참고한다.

## 지도 렌더링

직업 초상화는 `occupations`의 주민 번호를 선택한다. `diorama.ts`는 선택한 주민의 발밑에 고리를 놓고, 직교 카메라로 머리 위 좌표를 화면에 투영한다. 프레임마다 DOM 참조를 통해 설명 위치를 갱신하고 작업 문구가 달라질 때만 React에 알린다. 세로 화면에서는 추적 배율을 높이고 가로 화면에서는 주변 마을을 함께 보여 준다. 느린 프레임이 이어질 때의 렌더링 상한은 90만 픽셀, 일반 상한은 220만 픽셀이다.

`Game.tsx`에서 캔버스가 마운트된 뒤 Three.js 모듈을 불러온다. 렌더러는 세계의 표시 정보와 연도, 카메라, 재생·관찰·대화상자 상태를 받는다. 게임 시계와 애니메이션 프레임을 분리한다. 배속이 바뀌어도 시뮬레이션 틱과 난수 소비는 렌더링에 의존하지 않는다.

`Game.tsx`에서 `prefers-reduced-motion` 변경을 구독한다. 동작 줄이기가 적용되면 기본적으로 마을을 정지한다. 플레이어가 움직임을 켜면 지도에서만 애니메이션을 재생한다. 이 선택은 화면 상태로만 유지하며 기기 설정이 바뀌거나 화면을 다시 열면 초기화한다.

`mapGeneration`은 새 세계, 복원, 분기, 세계 전환과 불러오기를 구별하는 세션 내부 번호다. 번호가 바뀌면 진행 중인 공사를 폐기하고 새 세계를 완성 상태로 표시한다. 일반 진행에서는 새 부지만 별도 도형으로 조립하고 준공 후 마을 버퍼에 합친다. 주민의 위치와 공사 진행률은 저장하지 않는다.

`createIslandScene`은 직교 투영용 장면과 조명을 생성한다. 지형은 시드가 바뀔 때, 나무와 초지는 시드나 환경 구간이 바뀔 때, 마을은 시드나 건축 정보가 바뀔 때 교체한다. 날씨는 조명에만 반영한다. 평행세계 전환 때도 같은 갱신 경로를 사용한다.

각 정적 레이어는 꼭짓점 색을 가진 버퍼 하나와 공통 재질을 사용한다. 주민은 부위별로 인스턴스를 묶어 변환 행렬을 갱신한다. 이전 버퍼는 교체 시 해제한다. 화면이 닫히면 프레임 요청과 크기 관찰을 중지하고 GPU 자원을 정리한다. WebGL 2를 초기화할 수 없거나 컨텍스트를 잃으면 같은 게임 세션에 2D 캔버스를 연결한다. [3D 지도 설계](adr/0009-island-rendering.md)를 참고한다.

## AI 신뢰 경계

AI 어댑터 → 구조화 스키마 검증 → 허용 행동 타입/대상 검증 → 엔진 실행 조건 검증 → 엔진이 계산한 효과. AI 예상 수치는 권위 데이터가 아니다. 파싱 실패, timeout, 미지원 행동에서는 로컬 규칙 콘텐츠를 사용한다. 엔진 자체는 외부 API에 의존하지 않는다.

## 도구와 의존성

- Next/React: 현재 화면과 라우팅.
- Zustand 5.1.0을 사용한 [화면별 세션과 시간 진행](adr/0006-browser-session.md).
- TypeScript: strict, noUncheckedIndexedAccess, exactOptionalPropertyTypes.
- Biome: React/Next 권장 규칙 + any 금지 + engine import 제약. lint와 포맷을 담당한다.
- Vitest: Node 환경, 단위/구조 테스트. jsdom/React Testing Library는 아직 필요하지 않다.
- Playwright: build한 production 서버 및 별도 dev smoke.
- Vite는 Vitest의 테스트 도구이며 Next 앱 번들러를 대체하지 않는다.

라이브러리는 현재 사용한 것만 설치한다. 버전 선택과 대안은 [ADR 0001](adr/0001-phase-01-foundation.md)에 기록한다.
