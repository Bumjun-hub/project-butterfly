# ADR 0001: 빈 저장소에서 최소 개발 기반 구축

- 날짜: 2026-12-15
- 상태: 채택
- 범위: Phase 00 / 01

## 맥락

기존 프로토타입 이전을 요청받았지만 로컬에는 `.git`만 있고 커밋/코드/문서가 없다. Node 22.12.0, npm 10.9.0이 설치되어 있다. 이번 작업은 엔진 이전 전의 개발 기반으로 제한된다.

## 결정

1. 수동으로 Next.js App Router + React + strict TypeScript를 구성한다. 자동 생성기의 불필요한 스타일/상태/3D 패키지를 가져오지 않는다.
2. `src/engine`에는 고정 어휘만 넣는다. 별도 ES-only tsconfig, Biome, import 구조 검사로 UI와 런타임 독립성을 검증한다. 엔진 클래스나 WorldState를 앞서 구현하지 않는다.
3. Vitest는 Node 환경만 사용한다. 서버 화면은 실제 Next/Chromium E2E로 검증하므로 jsdom, React Testing Library, React용 Vite 플러그인은 설치하지 않는다.
4. 현재 Node에서 호환되는 버전을 정확히 고정하고 npm lockfile을 사용한다. Next/React 최신 호환 stable, TypeScript 5.9, Vitest 5를 사용한다. lint는 Next가 공식 지원하는 Biome 2.6을 선택하고 React/Next 도메인, any 금지, 엔진 import 제한을 구성한다. 전역 Node/npm은 변경하지 않는다.
5. 시스템 폰트를 사용해 빌드 시 외부 폰트 네트워크 의존을 만들지 않는다. 소개 화면의 지도는 정적 SVG이며 실제 WorldState 렌더링으로 표시하지 않는다.
6. 원본 부재를 명시하고, 추후 원본 보존/특성화/점진 이전 절차를 별도로 기록한다. Git 이력이나 remote를 수정하지 않는다.

## 근거와 대안

- 모든 계획 라이브러리 선설치: 현재 기능에 쓰이지 않아 제외한다.
- 즉시 전체 엔진 재작성: Phase 01 범위와 회귀 기준 부재 때문에 제외한다.
- Event Sourcing/DB: MVP의 Snapshot 복원 요구에는 과도하므로 후순위다.
- TypeScript 7: 초기 도구 조합과의 peer 범위를 확인하고, Next가 지원하는 TypeScript 5.9를 유지한다. 현재 기능에 최신 major 전환은 필요하지 않다.
- ESLint: 최신 10과 최신 Next 설정의 전이 의존성은 현재 Node 22.12와 맞지 않는다. 호환되는 9는 2026-08-06에 지원이 종료되었다. 지원 종료 도구를 고정하거나 engines를 무시하는 대신 Node 14.21.3 이상을 지원하는 Biome 2.6.11을 선택한다.
- React 컴포넌트 단위 테스트용 DOM 추가: 현재 정적 서버 화면에는 production E2E가 적합하다.

## 결과

기반 검증과 제품 규칙 구현을 분리한다. 게임 시스템을 이미 완성한 것으로 오해하지 않도록 README/화면/로드맵에 미구현 범위를 명시한다. Node 업그레이드나 추가 라이브러리 도입 시 peer/engines와 CI를 다시 확인한다.

공식 참고: [Next 설치와 린터 선택](https://nextjs.org/docs/app/getting-started/installation), [Biome](https://biomejs.dev/installation/quick-start/), [ESLint 지원 기간](https://eslint.org/version-support/), [Vitest](https://vitest.dev/guide/), [Next + Playwright](https://nextjs.org/docs/app/guides/testing/playwright). npm registry 메타데이터 조회 결과는 설치 버전/lockfile과 함께 판단한다.
