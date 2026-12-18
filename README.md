# PROJECT BUTTERFLY

**One Choice. Endless Worlds.**  
하나의 선택, 무수한 세계.

선택이 문명의 인과관계에 영향을 주고, 과거의 갈림길에서 평행세계를 만드는 PC 웹 문명 시뮬레이션을 개발합니다.

**Phase 10까지 구현했습니다.** 연대기의 ‘나비효과’에서 과거 선택이 어떤 변화와 사건을 일으켰는지 확인하세요. 갈림길에서 평행세계를 만들어 같은 섬의 다른 미래를 비교할 수 있습니다.

## 시작하기

- Node.js: `22.12.0`으로 검증 (`.nvmrc`). 지원 범위는 `package.json`의 `engines`를 참고하세요.
- npm: `10.9.0`으로 검증. npm 10 이상을 사용합니다.
- 별도 API 키, 환경 변수, 외부 서비스, DB가 필요하지 않습니다.

```powershell
npm ci
npm run dev
```

[http://localhost:3000](http://localhost:3000)에서 확인합니다. Windows/macOS/Linux 공통 npm 명령입니다. 서버 종료는 `Ctrl+C`입니다.

## 브라우저에서 플레이하기

3D 지도에서 **마을 관찰**을 켜면 날짜를 넘기지 않고도 다리 아래 물결이 폭포로 흐르고 해안으로 파도가 밀려오는 모습을 볼 수 있습니다. 낮에는 갈매기 세 마리가 섬 위를 돌고, 비나 눈이 오면 바람에 나무가 더 크게 흔들립니다.

맑은 날 **농부**를 선택하고 오른쪽 위 계절 버튼으로 **노을**을 고르면 밭에서 돌아와 강가의 모닥불에 모이는 모습을 볼 수 있습니다. **밤**으로 바꾸면 집 앞으로 돌아가고, **새벽**에는 다시 일터로 나섭니다. 비나 눈이 내리면 가까운 처마로 대피합니다.

**마을 관찰**을 켜면 날짜를 넘기지 않고 굴뚝에서 피어나는 연기와 강가의 모닥불을 볼 수 있습니다. 강수가 있는 해에는 3D 지도에 12~2월엔 눈이, 3~11월엔 비가 내립니다. 시드 `0`으로 새 세계를 만들고 **1년 진행**을 누른 뒤 **1개월 진행**을 두 번 누르면 눈이 봄비로 바뀝니다.

오른쪽 위 계절 버튼을 누르면 3D 마을의 조명을 **자동 → 노을 → 밤 → 새벽 → 낮 → 자동** 순서로 바꿀 수 있습니다. 자동 모드에서는 재생하거나 마을을 관찰할 때 약 32초에 하루가 흐릅니다. 게임 배속을 바꿔도 이 주기는 같습니다. ‘동작 줄이기’가 켜져 있어도 원하는 시간대를 직접 고를 수 있습니다.

달력에 따라 3월에는 봄꽃, 6월에는 여름 숲, 9월에는 단풍, 12월에는 눈 덮인 지붕을 볼 수 있습니다. 2D 지도에서는 계절에 따라 땅과 나무 색이 바뀝니다.

[플레이 화면](http://localhost:3000/)은 시드 12345의 첫 정착지에서 일시정지한 채 시작합니다. [프로젝트 소개](http://localhost:3000/about)는 별도로 볼 수 있습니다.

왼쪽 위 세계 이름을 눌러 이름을 바꿀 수 있습니다. 섬을 좌우로 드래그하거나 오른쪽 나침반을 열어 회전 버튼으로 45도씩 돌려보세요. +와 −로 확대·축소하고 맞춤 버튼으로 처음 구도로 돌아갑니다. WebGL 2에 접근할 수 없거나 그래픽 연결이 끊기면 2D 지도로 전환합니다. 이때도 확대·축소와 플레이는 계속할 수 있습니다.

왼쪽 아래에서 **농부·어부·짐꾼·물지게꾼** 초상화를 누르면 3D 지도에 해당 주민의 위치와 현재 작업이 표시됩니다. 같은 초상화나 작업 설명의 ×를 누르면 마을 전체를 관찰합니다. **관찰 종료**로 이전 배율에 돌아가세요. 일시정지 중에도 **마을 관찰**로 주민을 볼 수 있습니다. 기기의 동작 줄이기가 켜져 있으면 마을이 정지해 있습니다. 관찰이나 자동 진행 중에 **움직임 켜기**를 누르면 게임 안에서만 주민과 건물이 움직입니다. 새로고침하면 기기 설정을 다시 따릅니다.

1. 오른쪽 위 **게임 메뉴 → 새 세계**에서 이름과 시드를 정하세요. 시드 0을 쓰면 2년째 풍작을 만납니다.
2. 일시정지 상태에서 하단의 **1개월 진행**을 누르면 배속에 관계없이 한 달이 흐릅니다. 옆 화살표에서 **1년 진행**을 선택하면 한 번만 1년을 넘깁니다. **재생** 또는 스페이스바로 자동 진행을 시작하고 멈춥니다. 1배속은 약 1초에 한 달이며 2·5배속도 지원합니다. 밭은 달에 따라 변하고 12월이 지나면 수확과 인구·재정을 정산합니다. **다음 사건**은 한 번에 최대 100년을 탐색합니다.
3. 사건에서 비용과 위험을 보고 결정하세요. 선택하면 현재 배속으로 시간이 바로 흐르고, 재생 버튼 위에 지표·자원 변화와 획득한 특성이 6초간 표시됩니다. **결과 보기**를 누르면 잠시 멈추고 자세한 효과와 이후 판정 조건을 확인할 수 있습니다. 농법 연구를 선택하면 5년째 장터에서 농업 연구소를 세울 수 있습니다. 창을 닫으면 선택 기회가 유지됩니다. **개입하지 않고 1개월 진행**을 누르면 이번 기회를 포기하고 다음 달로 넘어갑니다.
4. **게임 메뉴**의 문명 지표, **특성과 효과**, **연간 결산**에서 변화와 수지를 확인하세요. 도움말에서 사건 자동 정지를 끄면 개입 없이 진행할 수 있습니다.
5. **연대기 → 평행세계 만들기**로 2년째 풍작을 다시 열고 이번에는 곡식을 나눠 보세요. 원본의 농법 연구 기록은 유지됩니다.
6. **평행세계**에서 비교 대상을 고르면 두 세계의 사건과 선택, 시대, 특성, 스탯과 자원이 나란히 표시됩니다. **원본 전환**이나 **분기 번호 전환**을 누르면 해당 세계에서 이어갈 수 있습니다. 현재 세계에서만 시간이 흐릅니다.
7. **저장**에서 브라우저 슬롯 3개 중 하나를 선택하거나 JSON 파일을 내려받으세요. 모든 평행세계와 현재 위치가 함께 저장됩니다. 자동 저장은 없습니다. 새로고침한 뒤에는 같은 메뉴에서 직접 불러오세요.

**사건으로 돌아가기 → 이 시점 복원**을 누르면 현재 세계의 해당 선택과 이후 기록이 사라집니다. 기존 분기점을 지우게 되는 사건에서는 평행세계 만들기만 가능합니다.

브라우저 슬롯은 같은 브라우저 프로필과 주소에서만 열립니다. 다른 기기로 옮기거나 브라우저 저장 공간이 부족할 때는 JSON 파일을 사용하세요. 모든 세계를 합친 저장 한도는 10만 년, 명령 20만 회, 파일 32MB입니다. Phase 07의 단일 세계 파일도 불러올 수 있습니다. 검증에 실패하면 현재 세계들이 유지됩니다.

규칙 4로 저장한 세계를 불러와도 과거 결정에 지연 효과가 새로 생기지 않습니다. 불러온 뒤 내린 결정부터 적용됩니다.

## 터미널에서 사건 선택하기

`npm ci` 이후 PowerShell에서 실행합니다. macOS와 Linux에서는 `npm.cmd`를 `npm`으로 바꾸세요.

```powershell
npm.cmd run simulate -- --report 0 next
npm.cmd run simulate -- --report 0 next 0-2-harvest=study
```

첫 명령은 시드 0의 첫 사건인 2년째 풍작에서 멈춥니다. `pending`에서 사건 ID, 선택지별 비용, 예상 변화 방향과 위험을 확인하세요. 두 번째 명령은 같은 세계를 다시 생성해 곡식 판매와 농법 연구를 실행합니다. `resolutions`에서 식량 −30, 재정 −8, 기술 +3을 확인할 수 있습니다.

각 명령은 처음부터 입력을 재생합니다. `next`는 다음 사건까지 최대 10,000년을 진행합니다. 숫자를 입력하면 해당 기간을 자동으로 진행합니다. 다음 해로 넘어가면 미선택 사건은 만료됩니다. `lastYear`는 선택 전 연간 결산이며 `world`는 모든 명령을 적용한 결과입니다.

### 연구가 문명에 남기는 변화

```powershell
npm.cmd run simulate -- --report 0 next 0-2-harvest=study next
npm.cmd run simulate -- --report 0 next 0-2-harvest=study next 0-5-market=academy 5
```

첫 명령은 2년째 농법을 연구하고 5년째 장터 청원에서 멈춥니다. ‘학문을 사랑하는 민족’ 특성 덕분에 농업 연구소를 세우는 선택이 열립니다. 이때 ‘기술 혁신기’는 2년 남았습니다.

두 번째 명령은 연구소를 세우고 10년째까지 진행합니다. 혁신기는 10년째 수확까지 적용된 뒤 끝납니다. 기존 특성과 새로 얻은 ‘자연과의 공존’은 유지됩니다. `civilization`에서 특성과 상태의 이름·효과·활성 여부·남은 기간을 확인하세요.

### 같은 해에 다른 선택을 하면

```powershell
npm.cmd run simulate -- --report 12345 58 12345-58-frontier=settle 42
npm.cmd run simulate -- --report 12345 58 12345-58-frontier=protect 42
npm.cmd run simulate -- --report 12345 58 12345-58-frontier=council 42
```

같은 날씨에서 58년째 ‘강 건너의 빈 땅’에 대한 결정만 바꾼 100년째 결과입니다.

| 선택        | 시대 | 인구 | 영토 | 식량 | 재정 |
| ----------- | ---- | ---: | ---: | ---: | ---: |
| 정착지 확장 | 도시 |  614 |    2 |  953 |  303 |
| 숲 보호     | 도시 |  450 |    1 |  529 |  259 |
| 이용권 조정 | 농경 |  280 |    1 |  247 |  329 |

## 개입 없이 세계 실행하기

`npm ci` 이후 웹 서버 없이 실행할 수 있습니다. 첫 번째 숫자는 시드이고, 나머지 숫자는 순서대로 진행할 틱 수입니다.

```powershell
npm run simulate -- 12345 100
npm run simulate -- 12345 1 73 2 24
```

1틱은 1년입니다. 두 명령은 같은 100년을 서로 다른 묶음으로 진행하며 전체 결과가 일치합니다. 아래 명령은 최종 세계와 마지막 1년의 결산을 함께 출력합니다.

```powershell
npm.cmd run simulate -- --report 12345 100
npm.cmd run simulate -- --report 42 100
```

Windows PowerShell에서는 `--report`가 생략되는 경우가 있어 `npm.cmd`를 사용합니다. macOS와 Linux에서는 `npm`으로 실행하세요.

| 규칙 버전 5, 100년째 | 시대 | 인구 | 식량 | 국가 재정 | 환경 |
| -------------------- | ---- | ---: | ---: | --------: | ---: |
| 시드 12345           | 농경 |  280 |  235 |       331 |   46 |
| 시드 42              | 도시 |  450 |  338 |       234 |   28 |

시드 12345의 100년째에는 식량 274를 수확하고 280을 소비했으며 기존 비축분에서 16이 상했습니다. 연초 257에서 연말 235로 줄어든 이유를 `lastYear`에서 확인할 수 있습니다. 계산 순서와 승급 기준은 [게임 규칙](docs/GAME_RULES.md)에 정리했습니다.

시드는 0~4,294,967,295 사이의 정수, 각 묶음은 1~10,000틱입니다. 결과는 터미널에 JSON으로 출력됩니다. 세계 이름 변경과 실패 처리는 [엔진 사용법](src/engine/README.md)을 참고하세요.

### 나비효과 재현하기

시드 0에서 2년째 풍작 때 ‘판매 대금으로 새 농법을 연구한다’를 선택하세요. 5년째 장터 청원은 건너뛰세요. 8년에 기술이 4, 경제가 2 오르고 15년에 ‘손을 멈춘 장인들’이 열립니다. 연대기에서 ‘이 사건의 원인 보기’를 누르면 연구를 결정한 해까지 거슬러 올라갑니다.

```powershell
npm.cmd run simulate -- --report 0 next 0-2-harvest=study 13
```

### 프로덕션 실행

```powershell
npm run build
npm run start
```

## 검증 명령

로컬에서는 PC 부하를 줄이기 위해 단위 테스트와 브라우저 검사를 각각 워커 하나로 실행합니다. 전체 검사 시간은 길어질 수 있습니다. 지도 해상도 조절만 확인할 때는 `npm test -- tests/unit/resolution.test.ts`로 브라우저와 빌드 없이 검사할 수 있습니다.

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

단계별 실행 결과와 검증 범위는 [검증 기록](docs/VERIFICATION.md)을 참고하세요.

## 현재 구현

- Next.js App Router, React, TypeScript strict와 Zustand 기반 플레이 화면, Three.js 로우폴리 3D 섬과 대체용 2D 지도.
- 정착 시대 초기 상태, 6개 핵심 스탯과 4개 자원, 시드 기반 난수, 고정 틱, 시간 진행·이름 변경 명령과 중복 실행 방지.
- 연간 생산과 소비, 수용력과 비축량에 따른 인구 증감, 세입과 유지비, 스탯 상호작용, 조건부 시대 전환.
- 기본 사건 5개와 후속 사건 3개, 행동 10종, 연말 선택 명령, 복합 행동 검증, 선택 결과와 비용 표시, 재발 제한과 영토 확장.
- 지연 효과 5종, 원인 선택과 후속 사건을 잇는 연대기, 지연 효과로 승급 기준을 넘었을 때의 원인 표시.
- 장기 특성 4개와 상태 효과 4개, 효과 갱신·상충·만료·조건 해제, 농업 연구소와 곡물 장터 선택지 해금.
- 사건과 결정, 시대 전환, 효과 변화를 기록하는 연대기와 사건 직전 복원, 버전과 기록을 검증하는 수동 저장.
- 사건 직전에서 평행세계 생성, 부모와 분기점 추적, 전환 및 두 세계의 역사·특성·지표 비교.
- 엔진/UI/렌더링/Worker를 분리할 디렉터리와 의존 경계 검사.
- Vitest, Playwright, Biome, 재현 가능한 npm lockfile, GitHub Actions QA 설정.
- 제품 설계, 규칙의 책임, Snapshot 분기, 원본 보존 이전 전략 문서.

Three.js를 직접 사용해 지형과 건물을 생성합니다. Recharts, Motion, React Three Fiber, Drei는 필요할 때 도입합니다. AI API, 로그인, Spring Boot, DB, Docker/배포는 이번 범위에 포함하지 않았습니다.

## 디렉터리

```text
src/
  app/                 Next.js 라우팅, 메타데이터, 전역 스타일
  components/          정적인 화면 컴포넌트
  engine/              세계 상태, 난수, 고정 틱, 명령, 결산, 사건과 행동, 특성과 효과, 연대기와 저장 검증
  features/world/      플레이 화면, 세션과 명령 어댑터
  rendering/           WorldState 기반 Three.js 섬, 카메라와 Canvas 2D 대체 지도
  workers/             추후 tick 실행 어댑터 경계 안내
scripts/simulate.ts    터미널에서 엔진을 실행하는 Node 어댑터
tests/
  unit/                재현성, 상태 격리, 입력 검증, 설계 제약과 엔진 의존 경계
  e2e/                 실제 서버/Chromium smoke 검사
docs/                  설계, 분석, 이전, 검증, ADR
```

## 문서

- [페이즈별 작업일지](docs/WORK_LOG.md)
- [프로젝트 분석](docs/PROJECT_AUDIT.md), [이전 전략](docs/MIGRATION.md)
- [게임 설계](docs/GAME_DESIGN.md), [아키텍처](docs/ARCHITECTURE.md), [게임 규칙](docs/GAME_RULES.md)
- [로드맵과 완료 기준](docs/ROADMAP.md), [테스트 계획](docs/TEST_PLAN.md), [실행 검증 기록](docs/VERIFICATION.md)
- [개발 지침](AGENTS.md), [기반 기술 선택](docs/adr/0001-phase-01-foundation.md), [결정론적 엔진 설계](docs/adr/0002-deterministic-ticks.md)
- [연간 결산과 시대 전환](docs/adr/0003-annual-settlement.md), [연말 사건과 선택](docs/adr/0004-year-end-events.md)
- [특성 획득과 효과 만료](docs/adr/0005-civilization-effects.md)
- [플레이 세션과 시간 진행](docs/adr/0006-browser-session.md)
- [사건 직전 복원과 저장 검증](docs/adr/0007-history-saves.md)
- [평행세계 분기와 저장 호환성](docs/adr/0008-parallel-worlds.md)
- [3D 지도와 렌더링 자원 관리](docs/adr/0009-island-rendering.md)

작업 시작 시 저장소에는 `.git`만 있었고, `main`은 커밋이 없는 브랜치였습니다. 분석하거나 이전할 기존 프로토타입은 로컬에서 확인되지 않았습니다. 원격의 실제 상태는 조회하지 않았습니다.

## 의존성 근거

2026-12-15에 공식 문서와 npm registry의 `engines`/`peerDependencies`를 확인했습니다. 실제 설치 버전은 `package.json`과 `package-lock.json`에 고정합니다.

- [Next.js 설치 및 Node 요구사항](https://nextjs.org/docs/app/getting-started/installation)
- [Next.js 린터 설정](https://nextjs.org/docs/app/getting-started/installation), [Biome 설치/설정](https://biomejs.dev/installation/quick-start/)
- [Vitest 설치 요구사항](https://vitest.dev/guide/)
- [Next.js와 Playwright](https://nextjs.org/docs/app/guides/testing/playwright), [Playwright 브라우저 설치](https://playwright.dev/docs/browsers)

Next.js build는 lint를 대신하지 않습니다. 현재 Node와 호환되면서 유지보수되는 Biome을 사용합니다. Next/React 권장 규칙과 명시적인 any 금지, 엔진 import 제한을 적용합니다. TypeScript와 브라우저 검사는 별도로 수행합니다. 선택 근거와 발견한 제한은 [ADR](docs/adr/0001-phase-01-foundation.md), [VERIFICATION](docs/VERIFICATION.md)에 기록합니다.
