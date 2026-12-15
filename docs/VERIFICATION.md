# Phase 00 / 01 실행 검증 기록

검증일: 2026-12-15. Windows PowerShell / Node v22.12.0 / npm 10.9.0.

상태: **Phase 00 / 01 로컬 검증 완료**. Phase 02 이상은 시작하지 않았다.

## 최종 결과

| 검사                   | 실제 결과                                                                          |
| ---------------------- | ---------------------------------------------------------------------------------- |
| 저장소/문서/Git 조사   | 시작 시 `.git`만 존재, `main` 초기 커밋 없음. 원본 프로토타입 없음                 |
| 공식 문서 / registry   | Node engines와 peerDependencies 확인, 최종 버전 고정                               |
| 최종 `npm ci`          | 성공, exit 0. Biome 기반 최종 lockfile에서 70 packages 설치                        |
| `npm run lint`         | 성공, exit 0. Biome 33개 파일 검사, 오류/경고 없음                                 |
| `npm run typecheck`    | 성공, exit 0. Next route 타입 생성 + 전체 strict + ES-only 엔진 검사               |
| `npm test`             | 성공, 2개 파일 / 4개 테스트 통과                                                   |
| `npm run build`        | 성공, exit 0. `/`, `/_not-found`, `/icon.svg` 정적 생성                            |
| `npm run test:e2e`     | 성공, Chromium desktop/narrow에서 6개 통과                                         |
| 최종 `npm run check`   | 성공, exit 0. 재설치 후 lint → typecheck → unit → build → production E2E 전체 실행 |
| `npm run test:e2e:dev` | 성공, exit 0. 실제 `next dev` 서버에서 동일 6개 통과                               |
| `npm audit --json`     | 성공, exit 0. 조회 시점 알려진 취약점 0건 (dev 포함)                               |
| 화면 수동 검토         | production E2E가 저장한 desktop 1280px / narrow 390px 전체 화면 스크린샷 확인      |
| Git 상태               | 새 파일만 존재. 사용자 파일 삭제/덮어쓰기, commit, fetch, push 없음                |

Playwright 6개는 3개 시나리오 × 2개 viewport다. 같은 검사를 production과 development에서 각각 실행했다. 서로 다른 게임 기능 12개를 검증했다는 의미가 아니다.

## 설치한 직접 의존성

| 구분                            | 버전            |
| ------------------------------- | --------------- |
| Next.js                         | 16.5.1          |
| React / React DOM               | 19.3.1 / 19.3.1 |
| TypeScript                      | 5.9.3           |
| Biome                           | 2.6.11          |
| Vitest / Vite                   | 5.1.2 / 8.4.3   |
| Playwright                      | 1.66.0          |
| @types/node                     | 22.20.8         |
| @types/react / @types/react-dom | 19.3.4 / 19.3.0 |

정확한 전이 의존성과 무결성 해시는 `package-lock.json`에 있다. 초기 검토에서 설치했던 ESLint 도구는 최종 manifest/lockfile에서 제거했다.

## 실행한 주요 명령

조사:

```powershell
Get-ChildItem -Force
rg --files
git status --branch --short
git branch --show-current
git ls-files
git log -5 --oneline
git remote -v
git show-ref
node --version
npm --version
```

공식 npm metadata는 `npm view`로 Next, React, TypeScript, ESLint와 하위 의존성, Vitest, Vite, Playwright, Biome의 version/engines/peerDependencies를 확인했다. 예를 들어 다음 조회를 실제 수행했다.

```powershell
npm view next version engines peerDependencies --json --registry=https://registry.npmjs.org --fetch-retries=0 --fetch-timeout=15000
npm view @biomejs/biome version engines --json
```

기반 설치와 최종 검증:

```powershell
npm install next@16.5.1 react@19.3.1 react-dom@19.3.1 --save-exact --no-audit --no-fund --fetch-retries=1 --fetch-timeout=30000
npm install --no-audit --no-fund --fetch-retries=1 --fetch-timeout=30000
npx playwright install chromium
npm run format
npm ci --no-audit --no-fund --fetch-retries=1 --fetch-timeout=30000
npm run check
npm run lint
npm run typecheck
npm run test:e2e
npm run test:e2e:dev
npm audit --json --fetch-retries=0 --fetch-timeout=15000
```

`check` 내부에서 `npm test`, `npm run build`, `npm run start -- --hostname 127.0.0.1 --port 3100`을 실제 실행했다. dev E2E 내부에서는 `npm run dev -- --hostname 127.0.0.1 --port 3100`을 실행했다. 서버는 테스트 종료 후 정리했으며 상시 서버를 남겨두지 않는다.

## 발견하고 해결한 문제

- 기존 구현 부재: 이전/기능 동등성 검증을 수행할 대상이 없었다. 빈 저장소라는 근거와 추후 보존 전략을 문서화했다.
- sandbox npm DNS 실패: 허용된 네트워크 실행 환경에서 공식 registry 조회/설치했다. 사용자 전역 registry 설정은 바꾸지 않고 저장소 `.npmrc`만 HTTPS로 지정했다.
- ESLint 호환성/지원 종료: 최신 묶음은 Node 22.13을 요구하고 호환되는 9는 EOL이었다. 유지보수되는 Biome으로 최종 확정했다. [ADR](adr/0001-phase-01-foundation.md) 참고.
- strict 타입 오류: `exactOptionalPropertyTypes`에서 Playwright `workers: undefined`를 허용하지 않아 명시적인 worker 수로 수정했다.
- Vite config 경고: ESM 구성 파일을 `vitest.config.mts`로 지정해 경고를 해결했다.
- 접근성/CSS: SVG title, ARIA의 적합성, CSS specificity 경고를 수정했다. 규칙을 끄거나 오류를 숨기지 않았다.
- 최초 E2E 환경 실패: sandbox의 가상 AppData가 별도 Chromium 캐시를 가리켜 브라우저 시작 전 6개가 실패했다. 브라우저 설치와 동일한 실행 환경에서 재실행하여 최종 통과했다. 제품 설정에 로컬 사용자 경로를 하드코딩하지 않았다.
- dev E2E 설정 오류: `defineConfig(base, override)`가 두 webServer 설정을 추가 병합하여 같은 포트에서 충돌했다. 객체 spread로 단일 dev webServer를 지정하고 lint/typecheck/dev E2E를 다시 통과했다.

## 제한과 미해결 범위

- 엔진/스탯 수식/사건/행동/효과/저장/분기/AI/3D는 미구현이므로 해당 기능의 테스트 결과도 없다. `TEST_PLAN.md`의 후속 QA는 계획이다.
- 원본 프로토타입이 제공되면 보존/실행 기준과 회귀 테스트를 별도로 확보해야 한다.
- GitHub Actions는 설정만 작성했다. 원격 실행, Linux, Firefox/WebKit, 실제 모바일 기기, 성능 측정은 검증하지 않았다.
- Playwright 실행 중 실행 환경의 `NO_COLOR`/`FORCE_COLOR` 충돌 안내가 Node 경고로 표시되었다. 제품 브라우저의 console/page error는 없었고 테스트 종료 코드는 0이다.
- 이 Codex sandbox에서 E2E를 재실행할 때는 Chromium 설치와 같은 실행 환경/캐시를 사용해야 한다. 일반 로컬 터미널에서는 README의 표준 명령을 사용한다.
