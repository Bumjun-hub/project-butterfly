# 테스트 및 QA 계획

## Phase 01 실제 검사 범위

- Vitest Node 환경: 고정된 6개 스탯/4개 자원/3개 시대 ID와 중복 금지, 엔진의 외부 의존 경계.
- 별도 엔진 TypeScript 프로그램: DOM/React/Node ambient 없이 컴파일. 앱 전체 strict 검사도 함께 실행.
- Biome: React/Next 권장 규칙, any 금지, 엔진의 UI/플랫폼 import 제한.
- Playwright: 실제 HTTP 응답, 한국어 메타데이터, 소개 화면과 미구현 안내, 설계 항목, 실제 앵커 이동, 키보드 skip link, 화면 overflow, console/page error.
- E2E는 넓은 화면과 390px 좁은 화면의 Chromium에서 실행한다. production build를 기본으로, dev 서버도 별도 검증한다.

계산 엔진이 없으므로 게임 규칙 테스트의 성공을 주장하지 않는다. 예제 덧셈 테스트나 가짜 WorldState로 기능 완료를 꾸미지 않는다.

## 후속 QA 매트릭스 (전부 계획)

| 요구        | 시나리오 / 검증                                                    | 도입 Phase     |
| ----------- | ------------------------------------------------------------------ | -------------- |
| 스탯 범위   | 경계 변화/복합 배율 후 0~100, NaN/Infinity 거부                    | 03             |
| 자원 유효성 | 0/부족/대량 수량, 인구 정수, 성장/소비 순서, 음수/무한 생성 방지   | 03             |
| 장기 안정   | 고정 Seed 집합의 장기 tick, 유한수/성장 제약/큐 크기 검사          | 03 이후        |
| 결정성      | 동일 상태/버전/Seed/명령의 deep equality, 다른 tick 배치 크기 비교 | 02 이후        |
| 배속 독립   | 동일 명령 tick에서 1x/배속 어댑터가 동일 상태 생성                 | 02/06          |
| 행동 제한   | 자원/기술/대상 부족 거부, 실패 시 상태+RNG+큐+역사 불변            | 04             |
| 선택 중복   | 동일 event/choice ID 재전송, 오래된 revision 거부                  | 04/06          |
| 사건 조건   | 조건 경계, 유효 선택지, cooldown/재발생, 동률 순서                 | 04             |
| 특성/효과   | 중복/갱신/stack 상한/만료 tick/해제/상충 우선순위                  | 05             |
| 비동기      | pause/재개, Worker 응답 역전/중복/종료, 명령 순서                  | 어댑터 도입 시 |
| 저장/복원   | JSON roundtrip, RNG/대기 사건/효과 보존, 이후 진행 결과 일치       | 07             |
| 잘못된 저장 | 잘린 JSON, 미지원 버전, NaN/음수/없는 참조, 활성 상태 불변         | 07             |
| 분기 격리   | 자식/원본 각 진행 후 반대편 상태·중첩 배열·RNG 불변                | 08             |
| 비교/인과   | 부모/fork 지점, delta, 원인 ID와 역사 연결 무결성                  | 08/10          |
| AI 경계     | 파싱 실패/미지원 행동/조작된 delta/timeout, 로컬 fallback          | 11             |

랜덤 테스트도 고정 Seed와 실패 명령 로그를 남긴다. 실패를 재현할 입력이 없는 비결정적 테스트를 만들지 않는다. 성능 수치는 환경/명령/샘플과 함께 실제 측정한 경우에만 보고한다.

## 실행 순서

`npm ci` → `npx playwright install chromium` → `npm run check` → `npm run test:e2e:dev`.

`npm run check`가 lint, route 타입 생성/전체+엔진 타입 검사, Vitest, build, production E2E를 실행한다. E2E 서버는 포트 3100을 점유하고 끝나면 종료한다. HTML 리포트와 실패 trace/스크린샷은 Git에서 제외한다. CI에서는 `npm ci`와 Linux 브라우저 시스템 의존성 설치 후 같은 check를 수행한다.

## 검증 보고

실행 시점의 실제 통과/실패 수와 제한을 [VERIFICATION](VERIFICATION.md)에 기록한다. 설정 파일이 존재한다는 사실만으로 CI가 원격에서 통과했다고 보고하지 않는다. 현재 수동 QA 범위에 Firefox/WebKit/실제 모바일/성능 측정은 포함하지 않는다.
