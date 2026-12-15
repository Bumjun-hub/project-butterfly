# PROJECT BUTTERFLY 개발 지침

## 범위와 현재 상태

- Phase 10까지 독립 엔진, 브라우저 플레이, 연대기와 저장·복원, 평행세계 분기와 비교, 로우폴리 3D 섬과 나비효과 추적을 구축했다. 다음 단계는 Phase 11 AI 선택지와 자유 입력이다. 후속 Phase는 별도 요청 후 진행한다.
- 이번 저장소는 코드와 커밋이 없는 상태에서 시작했다. 기존 프로토타입은 제공되지 않았다. 분석 근거는 `docs/PROJECT_AUDIT.md`에 기록한다.
- 구현 완료 여부는 README와 `docs/ROADMAP.md`를 기준으로 판단한다. 게임은 `/`, 소개 화면은 `/about`에 있다. 브라우저 슬롯과 JSON 저장은 수동이며 새로고침 후 직접 불러온다.

## 제품 원칙

- One Choice. Endless Worlds. / 하나의 선택, 무수한 세계.
- 스탯은 적게, 상호작용은 복잡하게, 선택은 자유롭게, 결과는 다양하게.
- 핵심은 정복이나 규모보다 선택의 인과관계와 평행세계의 차이다. 정해진 스토리보다 규칙의 상호작용을 우선한다.
- 핵심 스탯은 Economy, Technology, Happiness, Security, Environment, Stability 6개, 범위는 0~100이다. 추가하지 않는다.
- 주요 자원은 Population, Food, Treasury, Territory 4개다. 스탯과 수량을 구분한다.
- MVP 시대는 Settlement, Agricultural, Urban이다. 시간 경과만으로 승급시키지 않는다.
- 교육·의료·문화·외교·부패·갈등은 내부 요소, 정책, 특성, 상태 효과로 표현한다.

## 구조와 코드

- TypeScript strict를 유지한다. 불필요한 `any`, 오류 무시, 가짜 성공 처리를 금지한다.
- `src/engine`은 프레임워크 독립 TypeScript다. React, Next.js, Zustand, DOM, Node.js, 렌더러, 저장소를 참조하지 않는다. Biome import 제한과 구조 검사, 엔진 전용 tsc로 검증한다.
- UI/상태 저장소는 명령을 전달하고 결과를 표시한다. UI에 게임 규칙을 작성하지 않는다.
- 엔진은 `WorldState.rngState`를 입력받는 순수 난수 함수와 고정 tick을 사용한다. 엔진에서 `Math.random`, `Date.now`, 타이머에 의존하지 않는다.
- 모든 배속에서 같은 tick 전이를 사용한다. 난수 소비 순서나 계산 규칙이 바뀌면 `rulesVersion`과 재현 테스트를 함께 검토한다. 상태 형식과 명령 형식은 각각 별도 버전으로 관리한다.
- 설정 수치와 콘텐츠는 관리 가능한 데이터로 분리한다. 필요해질 때 모듈을 추가하며 빈 엔진 클래스와 과도한 추상화를 만들지 않는다.
- 행동 묶음은 사전 검증 후 원자적으로 실행한다. 실패 시 자원, RNG, 대기 효과 등 어떤 상태도 부분 변경하지 않는다.
- Snapshot은 Seed, RNG 내부 상태, 규칙 버전, tick, 대기 사건/효과까지 포함한다. 분기 간 가변 객체를 공유하지 않는다.
- 분기 ID는 저장본 안에서 생성 순으로 부여한다. 직접 복원 시 부모와 자식의 공통 기록을 지우지 않도록 `restoreBranch`를 사용한다. 단일 세계 저장 형식 1과 평행세계 저장 형식 2를 모두 검증한다.
- 연대기는 한 해씩 `record`로 전진한다. 사건 추첨 직전 상태를 기록하고 복원 시 추첨만 재현한다. 저장 검증은 시드부터 기록을 재계산하므로 수식·콘텐츠·표시 문구 변경 시 버전과 기존 파일 호환성을 검토한다.
- AI는 구조화된 제안을 내며 스키마와 엔진 검증을 통과해야 한다. WorldState 직접 수정과 AI가 제안한 수치의 무검증 적용을 금지한다.
- 외부 AI API, 로그인, 백엔드, DB는 해당 로드맵 단계에서 도입한다.
- Zustand, Recharts, Motion, Three.js 등은 실제 사용 단계에 설치한다. 의존성 추가 전 공식 문서, Node/peer 요구사항을 확인하고 lockfile을 갱신한다.

## 환경 파일과 API 인증 정보 보호

- `.env.example`을 포함한 모든 `.env` 계열 파일과 API 키·토큰·인증 정보가 담긴 파일은 절대 Git에 추가하거나 커밋·푸시·외부 업로드하지 않는다. 강제 추가도 금지한다.
- 커밋·푸시·업로드 전에 대상 파일과 변경 내용을 확인한다. 파일명과 관계없이 비밀값이 포함된 자료는 제외하고, 비밀값을 코드·문서·로그·채팅에 노출하지 않는다.

## 검증

- 설치는 `npm ci`, 기본 검증은 `npm run check`다. E2E 전 `npx playwright install chromium`이 필요하다.
- `npm run check`는 lint → 전체/엔진 타입 검사 → Vitest → production build → production E2E 순서다.
- `npm run test:e2e:dev`로 개발 서버도 확인한다. 단위 테스트는 Node 환경, 브라우저는 Playwright에서 검증한다.
- PowerShell에서 `npm.cmd run simulate -- --report 12345 100`으로 엔진과 마지막 해 결산을 확인한다. 1틱은 1년이다. 연초 수치로 생산·소비·인구·재정을 계산한 뒤 스탯을 함께 갱신하고 연말에 한 단계만 승급한다. 계수는 `src/engine/rules.ts`에서 관리한다.
- `npm.cmd run simulate -- --report 0 next`로 사건을 확인하고 끝에 `0-2-harvest=study`를 붙여 복합 행동을 실행한다. 사건은 승급 판정 뒤 발생하며 선택하지 않고 진행하면 만료된다. 날씨와 사건은 별도 난수 상태를 매년 한 번씩 갱신한다.
- `src/engine/civilization.ts`에서 특성과 상태 효과를 관리한다. 연초 효과를 결산에 적용하고, 만료와 조건을 처리한 뒤 사건을 뽑는다. 특성 및 효과 획득은 선택의 모든 행동이 성공한 뒤 한 번만 처리한다. 추가 난수는 소비하지 않는다.
- `consequences.ts`에서 선택 직후 예약하고 연말 스탯 갱신 다음에 지연 효과를 정산한다. `causality.ts`는 현재 연대기에서만 연결을 계산한다. 이전 규칙 4의 저장을 읽을 때 기존 결정은 예약에서 제외한다.
- 현재 테스트 범위는 엔진 규칙과 재현성, 특성 및 효과 생명주기, 세션 격리와 배속 독립성, 소개와 플레이 화면이다. 구현하지 않은 게임 규칙을 검증했다고 보고하지 않는다.
- 플레이 화면마다 별도 Zustand 저장소를 생성한다. 자동 진행은 한 번에 한 달씩 실행하고 12개월마다 엔진을 1년 진행한다. 분기별 경과 월을 저장한다. 사건 자동 정지는 기본으로 켜며 화면이 숨겨지거나 대화상자를 열 때 정지한다. 지도는 시각화에만 사용하며 엔진 난수를 소비하지 않는다.
- Three.js는 브라우저에서만 불러온다. 시각화 구간은 `src/rendering/landscape.ts`에서 관리한다. 상태가 바뀐 레이어만 교체하고 이전 버퍼와 렌더러 자원을 해제한다. 정지 화면의 반복 그리기, 분기 전환과 WebGL 2 미지원 시 2D 전환을 검사한다.
- 후속 엔진 QA는 `docs/TEST_PLAN.md`의 결정성, 자원 유효성, 원자성, 효과 생명주기, 저장/분기 격리를 포함한다.
- 실제 실행한 명령과 결과만 보고한다. 임의의 성능 수치나 테스트 통과 기록을 만들지 않는다.

## 화면과 문서

- 차콜, 아이보리, 절제된 골드, 역사/지도 모티프를 사용한다. 일반 관리 대시보드로 만들지 않는다.
- 최종 플레이 화면의 중심은 WorldState와 연동된 low-poly 디오라마다. Phase 01의 정적 삽화를 게임 세계로 설명하지 않는다.
- 핵심 스탯/자원은 간결하게 표시하고, 세부 정보는 필요할 때 제공한다. 키보드 접근성, 대비, reduced-motion을 유지한다.
- README, GAME_DESIGN, ARCHITECTURE, GAME_RULES, ROADMAP, TEST_PLAN을 실제 코드에 맞게 갱신한다. 계획과 완료를 명시적으로 구분한다.
- 중요한 결정은 `docs/adr`에 근거와 대안을 남긴다.

## 기존 작업과 Git

- 각 Phase를 끝낼 때 `docs/WORK_LOG.md`에 날짜, 변경 내용, 검증 결과, 남은 문제와 다음 작업을 기록한다. 대상 파일과 변경 내용을 검토하고 해당 Phase의 작업물과 일지를 함께 로컬 커밋한다. 커밋 해시를 사용자에게 보고한다. 원격 푸시는 별도 요청이 있을 때만 한다.
- 먼저 Git 상태와 관련 파일을 읽는다. 사용자 변경을 덮어쓰거나 삭제하지 않는다.
- 프로토타입이 추후 제공되면 원본을 보존하고 실행/회귀 기준을 기록한 후 단계적으로 이전한다. `docs/MIGRATION.md`를 따른다.
- Conventional Commits를 권장한다. 명시적 요청 없이 원격 push, 강제 push, 이력 재작성을 하지 않는다.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
