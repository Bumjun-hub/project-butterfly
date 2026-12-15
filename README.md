# PROJECT BUTTERFLY

**One Choice. Endless Worlds.**  
하나의 선택, 무수한 세계.

선택이 문명의 인과관계에 영향을 주고, 과거의 갈림길에서 평행세계를 만드는 PC 웹 문명 시뮬레이션을 개발합니다.

**Phase 00 / Phase 01을 완료**했습니다. Phase 02는 시작하지 않았습니다. 실행 화면은 프로젝트 소개이며, 세계 생성·시간 진행·게임 플레이·저장·분기·AI·3D는 아직 구현하지 않았습니다.

## 시작하기

- Node.js: `22.12.0`으로 검증 (`.nvmrc`). 지원 범위는 `package.json`의 `engines`를 참고하세요.
- npm: `10.9.0`으로 검증. npm 10 이상을 사용합니다.
- 별도 API 키, 환경 변수, 외부 서비스, DB가 필요하지 않습니다.

```powershell
npm ci
npm run dev
```

[http://localhost:3000](http://localhost:3000)에서 확인합니다. Windows/macOS/Linux 공통 npm 명령입니다. 서버 종료는 `Ctrl+C`입니다.

프로덕션 실행:

```powershell
npm run build
npm run start
```

## 검증 명령

처음 E2E를 실행할 때 Chromium을 설치합니다. Linux CI는 `npx playwright install --with-deps chromium`을 사용합니다.

```powershell
npx playwright install chromium
npm run check
```

| 명령                   | 동작                                                             |
| ---------------------- | ---------------------------------------------------------------- |
| `npm run lint`         | Biome React/Next 규칙, 경고도 실패 처리, 엔진의 플랫폼 의존 제한 |
| `npm run format`       | Biome 코드 포맷 적용                                             |
| `npm run typecheck`    | Next route 타입 생성, 전체 strict 검사, DOM 없는 엔진 별도 검사  |
| `npm test`             | Vitest Node 환경 단위/구조 검사                                  |
| `npm run test:watch`   | Vitest watch                                                     |
| `npm run build`        | Next.js production build                                         |
| `npm run test:e2e`     | production 서버에서 Chromium 넓은/좁은 화면 검증 (build 선행)    |
| `npm run test:e2e:dev` | 같은 E2E를 Next 개발 서버에서 검증                               |
| `npm run check`        | lint → typecheck → unit → build → production E2E                 |

E2E는 `127.0.0.1:3100`을 사용하고 서버를 직접 시작/종료합니다. 이 포트가 비어 있어야 합니다. 기본 개발 포트 3000과 분리했습니다. 실패 보고서는 `playwright-report/`, trace/스크린샷은 `test-results/`에 생성됩니다.

2026-12-15 Windows / Node 22.12.0에서 최종 `npm ci`, `npm run check`, 개발 서버 E2E를 실행했습니다. lint·전체/엔진 타입 검사·production build 통과, Vitest 4개, production E2E 6개, dev E2E 6개 통과를 확인했습니다. 원격 GitHub Actions 실행은 아직 확인하지 않았습니다. 상세한 명령과 제한은 [검증 기록](docs/VERIFICATION.md)을 참고하세요.

## 현재 구현

- Next.js App Router, React, TypeScript strict 및 최소 CSS 기반 소개 화면.
- 고정된 6개 핵심 스탯, 4개 자원, 3개 시대의 설계 어휘와 타입. 수치 계산 로직은 없습니다.
- 엔진/UI/렌더링/Worker를 분리할 디렉터리와 의존 경계 검사.
- Vitest, Playwright, Biome, 재현 가능한 npm lockfile, GitHub Actions QA 설정.
- 제품 설계, 규칙의 책임, Snapshot 분기, 원본 보존 이전 전략 문서.

Zustand, Recharts, Motion, Three.js/R3F/Drei는 필요한 Phase에 설치합니다. AI API, 로그인, Spring Boot, DB, Docker/배포는 이번 범위에 포함하지 않았습니다.

## 디렉터리

```text
src/
  app/                 Next.js 라우팅, 메타데이터, 전역 스타일
  components/          정적인 화면 컴포넌트
  engine/              플랫폼 독립 설계 어휘 (실제 엔진은 Phase 02)
  features/world/      추후 UI/명령 어댑터 경계 안내
  rendering/           추후 WorldState 시각화 경계 안내
  workers/             추후 tick 실행 어댑터 경계 안내
tests/
  unit/                설계 제약과 엔진 의존 경계
  e2e/                 실제 서버/Chromium smoke 검사
docs/                  설계, 분석, 이전, 검증, ADR
```

## 문서

- [프로젝트 분석](docs/PROJECT_AUDIT.md), [이전 전략](docs/MIGRATION.md)
- [게임 설계](docs/GAME_DESIGN.md), [아키텍처](docs/ARCHITECTURE.md), [게임 규칙](docs/GAME_RULES.md)
- [로드맵과 완료 기준](docs/ROADMAP.md), [테스트 계획](docs/TEST_PLAN.md), [실행 검증 기록](docs/VERIFICATION.md)
- [개발 지침](AGENTS.md), [기술적 결정](docs/adr/0001-phase-01-foundation.md)

작업 시작 시 저장소에는 `.git`만 있었고, `main`은 커밋이 없는 브랜치였습니다. 분석하거나 이전할 기존 프로토타입은 로컬에서 확인되지 않았습니다. 원격의 실제 상태는 조회하지 않았습니다.

## 의존성 근거

2026-12-15에 공식 문서와 npm registry의 `engines`/`peerDependencies`를 확인했습니다. 실제 설치 버전은 `package.json`과 `package-lock.json`에 고정합니다.

- [Next.js 설치 및 Node 요구사항](https://nextjs.org/docs/app/getting-started/installation)
- [Next.js 린터 설정](https://nextjs.org/docs/app/getting-started/installation), [Biome 설치/설정](https://biomejs.dev/installation/quick-start/)
- [Vitest 설치 요구사항](https://vitest.dev/guide/)
- [Next.js와 Playwright](https://nextjs.org/docs/app/guides/testing/playwright), [Playwright 브라우저 설치](https://playwright.dev/docs/browsers)

Next.js build는 lint를 대신하지 않습니다. 현재 Node와 호환되면서 유지보수되는 Biome을 사용합니다. Next/React 권장 규칙과 명시적인 any 금지, 엔진 import 제한을 적용합니다. TypeScript와 브라우저 검사는 별도로 수행합니다. 선택 근거와 발견한 제한은 [ADR](docs/adr/0001-phase-01-foundation.md), [VERIFICATION](docs/VERIFICATION.md)에 기록합니다.
