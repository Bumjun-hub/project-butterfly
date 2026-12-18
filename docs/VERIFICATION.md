# 실행 검증 기록

## 2026-12-18 · UI 4차 · 마을 소식

- npm.cmd run check에서 린트, 전체·엔진 타입 검사, 단위 132개, 프로덕션 빌드와 Chromium 52개가 통과했다. 시드 0에서 교사와 농업 학당 알림, 목록 재열기 및 새 세계 초기화를 검사했다.
- 추가한 시드 42 전환 테스트는 npm.cmd run test:e2e -- tests/e2e/island.spec.ts --grep "시대 발전" --reporter=list로 두 화면 모두 통과했다. 농경 시대 직전과 직후 저장본을 불러와 전환 때만 알림이 표시되는지 확인했다.
- 개발 서버 Chromium에서 1280px 일반 모션과 390px 동작 줄이기 화면을 확인했다. WebGL 2를 끈 상태에서 연구 후 분기해 배급을 선택하자 학당 기록이 사라지고 창고지기와 공동 창고만 표시됐다.

## 2026-12-18 · UI 4차 · 주민 상세 카드

- npm.cmd run check에서 린트, 타입 검사, 단위 132개, 프로덕션 빌드와 Chromium 50개가 통과했다. 키보드로 농부 정보를 열고 연도 변경 후 이름과 결산을 확인했다. 교사와 학당 정보의 연결, 닫은 뒤 추적 유지 및 자동 진행 정지를 검사했다.
- 개발 서버에서 390px 터치 에뮬레이션으로 어부, 짐꾼, 물지게꾼과 교사 카드를 열었다. 320·390·1280px에서 배치를 확인했다. 시드 0의 3년 1월에 학당의 기술 연구 한도 +3과 마을 전체 수확 113, 소비 104를 확인했다.

## 2026-12-18 · UI 4차 · 건물 상호작용

- npm.cmd run check에서 린트, 전체·엔진 타입 검사, 단위 테스트 132개, 프로덕션 빌드, Chromium 48개가 통과했다.
- 마을과 강조 메시의 위치 버퍼 공유, 학당이 없는 세계로 교체한 뒤 선택 해제, 회관 강조와 드래그 구분, 학당 카드와 자동 진행 정지, 교사 추적을 검사했다.
- 개발 서버 Chromium의 390×844 터치 에뮬레이션에서 회관과 농업 학당을 탭했다. 시드 0의 2년 1월에 집계 전, 3년 1월에 기술 연구 한도 +3을 확인했다. Esc와 카드 바깥 탭으로 닫았다.

## 2026-12-18 · 새 직업 등장 효과

- npm.cmd run check에서 린트, 타입 검사, 단위 131개, 프로덕션 빌드와 Chromium 46개가 통과했다. 교사 1명과 연구원·숲지기 2명의 등장 순서, 기존 직업 제외 및 동작 줄이기를 검사했다.
- 개발 서버 Chromium 390px·1280px에서 교사 추적과 두 초상화의 등장 장면을 확인했다. 별도 브라우저 세션에서 창고지기가 있는 저장을 불러오고 교사가 있는 원본으로 전환하는 동안 등장 애니메이션 시작 이벤트는 0건이었다.

## 2026-12-18 · 직업 초상화 통합

- npm.cmd run check에서 린트, 타입 검사, 단위 테스트 131개, 프로덕션 빌드와 Chromium 테스트 46개가 통과했다. 시드 0의 두 선택 후 직업 7개의 순서, 마지막 직업 노출과 교사 추적·해제를 검사했다.
- 개발 서버에서 320~1920px 사이 12개 크기의 기본 화면과 교사 추적 중 6개 크기를 검사했다. 1280px에서 320px로 줄인 후 교사·연구원·숲지기 초상화를 확인하고 이전 직업 버튼으로 이동했다.

## 2026-12-18 · 플레이 UI 3차 개선

- npm.cmd run check에서 린트, 전체·엔진 타입 검사, Vitest 131개, 프로덕션 빌드와 Chromium 46개가 통과했다.
- 키보드 선택 후 증감량, 나비 애니메이션, 첫 월 진행, 1.5초 뒤 표시 제거, 재생 재개 시 중복 표시 방지를 검사했다. 동작 줄이기에서는 증감 표시와 나비 애니메이션이 없고 결과 문구가 유지되는지 확인했다.
- 개발 서버 Chromium에서 320·390·670px 너비로 선택지를 누른 상태의 축소 비율(0.985), 식량·재정 증감 표시, 일시정지 후 1개월 진행 네 번을 확인했다.

## 2026-12-18 · 플레이 UI 2차 개선

- 개발 서버에서 Chromium으로 320~1920px의 12개 화면 크기와 교사 추적 6개 크기를 검사했다. 좁은 화면에서 깃발을 줄인 뒤 주요 조작 영역의 겹침과 가로 넘침 검사에서 문제가 발견되지 않았다.
- CSS 선택자 우선순위 경고 수정 후 npm.cmd run check 통과. 린트, 전체·엔진 타입 검사, 단위 131개, 프로덕션 빌드와 Chromium 44개를 포함한다. 월 진행 테스트에서 12월과 다음 1월의 눈금 수도 검사했다.
- 프로덕션 빌드 이후 강 풍경을 공동 창고에서 강 건너 빈 땅 사건으로 옮겼다. 최종 코드에서 Biome 검사와 React 정적 렌더링으로 사건 8종의 들판·강·건물 표시를 확인했다. 이 연결 수정 뒤 전체 빌드는 반복하지 않았다.

## 2026-12-18 · 플레이 UI와 문구 가독성

- 로컬 개발 서버에서 Chromium 한 개로 320~1920px의 12가지 화면 크기를 확인했다. 가로 670px에서 자원과 메뉴 영역이 겹치던 문제를 수정하고 다시 검사했다.
- 시드 0에서 농법 연구 후 교사를 추적했다. 320×568 화면에서 선택 결과가 주민을 가려 작은 화면의 추적 중에 결과를 한 줄로 접었다. 320, 360, 390, 670, 844, 1280px에서 추적 문구와 주변 조작부의 겹침을 확인했다.
- Windows에서 npm.cmd run check가 종료 코드 0으로 완료됐다. Biome, 전체와 엔진 타입 검사, 단위 검사 131개, 프로덕션 빌드, 데스크톱 및 390×844 Chromium 총 44개 검사가 통과했다.

## 2026-12-18 · GitHub Actions 데스크톱 검사 안정화

- d9ad320에서 npm.cmd run check의 린트, 타입 검사, 단위 테스트 131개와 빌드가 통과했다. 샌드박스의 Chromium 경로 오류로 E2E는 설치된 브라우저로 별도 실행해 44개가 통과했다.
- [GitHub 두 번째 실행](https://github.com/Bumjun-hub/project-butterfly/actions/runs/50230990757)에서 37개 통과, 데스크톱 7개 실패를 확인했다. 저장 복원, 평행세계 두 건, 인과관계, 주민 추적, 준공, 풍년 자동 정지가 해당한다.
- 설정 수정 후 npm.cmd run lint와 npm.cmd run typecheck가 통과했다. Windows에서 CI=1로 npm.cmd run test:e2e -- --retries=0 --reporter=list를 실행해 두 화면 44개 검사가 1.8분에 통과했다.

## 2026-12-18 · 건물과 주민의 생산 기여

- npm.cmd run lint, npm.cmd run typecheck, npm.cmd test를 실행했다. 20개 파일에서 131개 검사가 통과했다. 맑은 해와 강수, 일손 부족, 실제 부패량 상한, 목표와 연구 한도, 저장 변조와 이전 규칙 재생을 검사했다.
- 변경 전 컴파일한 엔진으로 만든 규칙 5 평행세계 저장을 새 엔진에서 읽어 학당 복원을 확인했다. 선택 없는 시드 12345와 42의 100년 후 시대, 인구, 식량, 재정, 환경은 README와 일치했다.
- 개발 서버에서 Chromium 한 개로 390×844, 동작 줄이기 설정으로 시드 0의 2년 풍년 판매를 선택했다. 3년 결산에 세입 15와 상인 기여 +3을 확인했다. 프로덕션 빌드와 전체 E2E는 생략했다.

## 2026-12-18 · 전담 주민과 일터 추적

- 변경한 TypeScript 파일의 Biome 검사, CSS 린트와 `tsc --noEmit`을 통과했다. `npm.cmd test -- tests/unit/workers.test.ts tests/unit/landmarks.test.ts tests/unit/routine.test.ts tests/unit/life.test.ts tests/unit/rendering.test.ts`에서 5개 파일 25개 검사가 통과했다.
- 개발 서버와 Chromium 한 개로 시드 0에서 농법 연구를 선택했다. 390×844에서 교사 추적 중 눈으로 인한 작업 중단, 맑은 해의 수업 문구와 표시 범위를 확인했다. 1280×720에서 움직임을 켜고 관찰 종료 후 추적 표시가 닫히는지 검사했다.
- 별도 로컬 렌더링 검사에서 건물 9종이 모두 있는 도시를 구성해 건물별 시야를 확인했다. 같은 렌더러로 직업 9종을 비교하는 24프레임 GIF를 만들었다. 전체 빌드와 브라우저 회귀 검사는 실행하지 않았다.

## 2026-12-18 · 선택별 건물

- 변경 코드와 테스트 9개 파일의 Biome 검사 및 `tsc --noEmit` 통과. `npm.cmd test -- tests/unit/landmarks.test.ts tests/unit/life.test.ts tests/unit/rendering.test.ts tests/unit/branches.test.ts tests/unit/routine.test.ts`에서 5개 파일 23개 검사가 통과했다.
- 개발 서버의 Chromium 하나로 시드 0을 사용했다. 첫 시도에서 호황에만 열리는 복합 선택지가 없어 일반 배급, 판매와 연구를 각각 검사했다. 1280×720에서 세 시설과 최초 건립 연도를 확인했다. 판매 시 건설 시작과 완료를 검사했다. 장터 앞 나무와 창고 옆 배럴 배치를 조정했다. 390×844에서 선택 예고, 학당, 건립 기록과 가로 넘침 여부를 확인했다. 전체 빌드와 브라우저 회귀 검사는 생략했다.

## 2026-12-18 · 자연환경 애니메이션

- 변경한 코드와 테스트 5개 파일의 Biome 검사 및 `tsc --noEmit` 통과. `npm.cmd test -- tests/unit/nature.test.ts tests/unit/rendering.test.ts tests/unit/routine.test.ts tests/unit/atmosphere.test.ts tests/unit/seasons.test.ts tests/unit/resolution.test.ts`에서 6개 파일 14개 검사가 통과했다.
- 개발 서버에 Chromium 하나로 접속해 1280×720에서 동작 줄이기 중 화면 일부가 고정되는지, 움직임을 켠 뒤 바뀌는지, 관찰 종료 후 다시 고정되는지 비교했다. 낮과 밤 화면을 캡처했고 콘솔 오류와 페이지 오류는 없었다. 960×568에서 관찰 화면의 일부를 32프레임 GIF로 기록했다. 전체 빌드와 브라우저 회귀 검사는 생략했다.

## 2026-12-18 · 주민의 하루

- `npm.cmd test -- tests/unit/routine.test.ts tests/unit/life.test.ts tests/unit/seasons.test.ts tests/unit/atmosphere.test.ts tests/unit/rendering.test.ts`로 5개 파일 17개 검사를 통과했다. 초기 검사에서 두 번째 대피 시 이전 길을 따라가던 문제를 찾아 수정했다. 변경 코드의 Biome 검사와 `tsc --noEmit`도 통과했다.
- 기존 개발 서버와 별도 Chromium 하나로 1100×680에서 농부를 선택하고 노을, 밤, 새벽으로 전환했다. 세 주민이 모인 화면과 귀가, 출근 표시를 확인했다. 시드 0의 1년 1월과 3월에서 눈·비 대피 문구를 확인했다. PC 부하를 줄이기 위해 전체 빌드와 브라우저 회귀 검사는 생략했다.

## 2026-12-18 · 3D 지도 해상도 자동 조절

- 개발 서버에서 별도 Chromium과 SwiftShader를 사용했다. 1920×960에서 관찰을 시작하고 2.2초 뒤 `requestAnimationFrame` 간격 30개의 합으로 초당 콜백 수를 계산했다. 기본 세계의 맑은 날, 시드 0에서 1년 진행한 1월의 눈, 같은 해 3월의 비 순으로 실행했다.
- 변경 전후 맑음 16.4 → 25.0, 눈 16.7 → 23.4, 비 15.7 → 19.6회/초였다. 관찰 중 내부 해상도는 1342×671에서 980×490으로 줄었다. 조건별 한 차례의 짧은 측정이며 하드웨어 GPU의 실제 표시 속도나 장시간 성능을 보장하지 않는다.

## 2026-12-18 · 강수와 마을 불빛

- 개발 중 `npm.cmd run test:e2e:dev -- tests/e2e/weather.spec.ts --reporter=list --output build/fx1`으로 Chromium 두 화면 검사를 통과했다. 화면 검토 후 모닥불 주변 나무 배치와 입자 크기를 조정했다.
- 최종 `npm.cmd run check` 종료 코드 0. Biome, 전체 및 엔진 타입 검사, Vitest 14개 파일 110개 테스트, 프로덕션 빌드와 Chromium 44개 검사가 통과했다.
- 시드 0의 겨울밤과 봄 새벽을 캡처했다. 1280×720에서 눈송이와 굴뚝 연기, 강가의 불꽃을, 390×844에서 빗줄기와 마을을 확인했다. 좁은 화면은 데스크톱 Chromium에서 검사했다.

## 2026-12-18 · 사계절과 낮밤 전환

- Windows에서 `npm run check` 종료 코드 0. Biome 103개 파일, 전체 및 엔진 타입 검사, Vitest 13개 파일 108개 테스트, Next.js 빌드, 프로덕션 Chromium 42개 검사가 통과했다.
- `npm.cmd run test:e2e:dev -- tests/e2e/seasons.spec.ts --reporter=list --output build/day2`로 데스크톱과 좁은 화면에서 계절과 조명 고정 검사 2개가 통과했다. 첫 화면 확인 후 창틀에 잘리던 빛과 좁은 화면의 바다 경계를 조정했다. 최종 프로덕션 캡처에서 겨울 밤의 달 아이콘과 창문, 가로등을 확인했다.
- 개발 서버에서 임시 Playwright 검사로 ‘마을 관찰’을 눌러 0년 1월에 노을, 밤, 새벽, 다시 낮 표시를 확인하고 관찰 종료 뒤 정지 상태를 검사했다. 1280×720과 390×844에서 모두 통과했다. 임시 검사 파일은 제거했다. 실제 휴대폰에서는 실행하지 않았다.

## 2026-12-18 · GitHub Actions 연속 진행 검사

- [커밋 3d595e7의 실패 로그](https://github.com/Bumjun-hub/project-butterfly/actions/runs/49599083342/job/152737066395)에서 데스크톱 Chromium의 연속 진행 검사만 실패했다. 첫 실행과 재시도 모두 15초 안에 5년까지 도달했다. 6년 도달까지 걸리는 실제 시간은 실행 환경에 따라 달라진다.
- 연속 진행 검사에서 동작 줄이기를 적용하고 페이지를 열기 전에 가상 시계를 설치했다. 플레이어와 같은 버튼으로 진행하고 화면에 표시된 달력과 사건을 읽는다. 엔진, 게임 타이머, 공통 제한 시간과 재시도 횟수는 유지했다.
- Windows에서 `npm.cmd run test:e2e:dev -- tests/e2e/play.spec.ts -g "pauses, changes speed" --workers=2 --reporter=list`로 두 화면에서 통과했다. 이후 장터 알림 검사도 추가했다.
- 최종 `npm run check`에서 린트, 전체 및 엔진 타입 검사, 단위 테스트 105개, 빌드와 프로덕션 브라우저 검사 40개가 모두 통과했다.
- `npm.cmd run test:e2e -- tests/e2e/play.spec.ts -g "pauses, changes speed" --repeat-each=3 --retries=0 --workers=2 --reporter=list --output build/clock-repeat`로 재시도 없이 6회 모두 통과했다.

## Phase 10 이후 마을 중심 플레이 화면

2026-12-15 Windows PowerShell과 Chromium에서 검증했다.

- 개발 서버에서 `npm.cmd run test:e2e -- --config playwright.active.config.ts tests/e2e/life.spec.ts tests/e2e/play.spec.ts tests/e2e/island.spec.ts tests/e2e/month.spec.ts --output build/ui-pass2 --reporter=list --trace off --workers=2`로 22개가 통과했다. 임시 설정은 제거했다.
- [화면 검수](../design-qa.md)에 1821×864와 390×844 화면을 비교한 결과를 기록했다. 좁은 화면에서 동작 줄이기 안내와 자원 사이의 간격, 선택 요약과 직업 버튼의 배치를 확인했다.
- CSS 선택자 순서 경고를 해결했다. 첫 프로덕션 브라우저 검사에서 38개가 통과했다. 농부가 이미 일을 마친 뒤 ‘밭고랑 정비’를 기다리거나 이동 중인 설명 버튼을 클릭하려다 시간 제한을 넘겼다. 이동 중인 설명은 Enter로 닫고 고정된 초상화는 다시 클릭하는 방식으로 검사했다.
- 두 차례 재검에서 각각 39개가 통과했다. 날짜 설정 후 움직임을 먼저 켜면 농부가 밭을 떠나는 시점에 따라 1월 또는 2월 검사에서 같은 문제가 재현됐다. 두 검사 모두 동작 줄이기 상태에서 ‘밭고랑 정비’를 확인한 다음 움직임을 켜고 걷기 상태를 검사하도록 순서를 고정했다. 게임의 이동 속도와 검사 제한 시간은 유지했다.
- 최종 `npm run check` 종료 코드 0. Biome 99개 파일, 전체 및 엔진 타입 검사, Vitest 12개 파일 105개 테스트, Next.js 프로덕션 빌드, 데스크톱과 좁은 화면의 Chromium 40개가 통과했다.

## Phase 10 이후 사건 선택과 자동 재생

2026-12-15 Windows PowerShell에서 검증했다.

- `npm run check` 종료 코드 0. Biome 98개 파일, 전체 및 엔진 타입 검사, Vitest 12개 파일 105개 테스트, Next.js 빌드, 프로덕션 Chromium 38개 통과.
- `node_modules/.bin/playwright.cmd test --config playwright.active.config.ts tests/e2e/play.spec.ts tests/e2e/archive.spec.ts tests/e2e/branches.spec.ts tests/e2e/consequences.spec.ts --trace off`로 개발 서버의 Chromium 검사 18개 통과. 임시 설정은 제거했다.
- 1280×720과 390×844에서 시드 0의 풍작 사건에 농법 연구를 선택했다. 창이 닫히고 2배속으로 2년 2월에 도달한 화면에서 기술 +3, 식량 −30, 국가 재정 −8과 획득한 특성을 확인했다. ‘결과 보기’로 상세 내역에 진입한 뒤에는 시간이 멈춰 있었다.
- 개발 서버 검사와 단위 테스트를 동시에 실행했을 때 10만 틱 경계 시드 검사가 5초 제한을 초과했다. 테스트 제한과 시뮬레이션 규칙을 유지하고 검사를 순차 실행했다.
- 개발 서버의 별도 임시 검사에서 5배속으로 2년 풍작 선택 후 요약이 접혀도 ‘결과 보기’와 재생 상태가 유지되고 5년 1월 새 장터 사건에서 자동으로 멈추는 것을 확인했다. 검사와 임시 설정은 제거했다.

## Phase 10 이후 동작 줄이기와 마을 움직임

2026-12-15 Windows PowerShell에서 검증했다.

- `npm run check` 종료 코드 0. Biome 98개 파일, 전체 및 엔진 타입 검사, Vitest 12개 파일 105개 테스트, Next.js 빌드, 프로덕션 Chromium 38개 통과.
- 개발 서버에서 임시 Playwright 검사로 Chromium 1920×912, 시드 12345, 2년 1월, 인구 104명, 1배속과 마을 관찰을 재현했다. 동작 줄이기를 적용하면 달력이 바뀌어도 다리 위 두 주민의 위치가 그대로였다. 수정 후 2월에 ‘움직임 켜기’를 누르고 4월과 6월에 다리 주변을 촬영해 주민들이 이동한 모습을 확인했다.
- `node_modules/.bin/playwright.cmd test --config playwright.active.config.ts tests/e2e/life.spec.ts tests/e2e/month.spec.ts --trace off`로 개발 서버에서 Chromium 1280×720과 390×844의 관련 검사 8개 통과. 농부 활동 변화, 관찰 중 날짜 유지, 움직임 끄기와 기기 설정 변경을 확인했다. 임시 검사와 설정은 제거했다.

## Phase 10 이후 기본 월 단위 진행

2026-12-15 Windows PowerShell에서 검증했다.

- `npm run check` 종료 코드 0. Biome 98개 파일, 전체 및 엔진 타입 검사, Vitest 12개 파일 105개 테스트, Next.js 빌드, 프로덕션 Chromium 36개 통과.
- `node_modules/.bin/playwright.cmd test --config playwright.active.config.ts tests/e2e/month.spec.ts tests/e2e/play.spec.ts tests/e2e/consequences.spec.ts tests/e2e/island.spec.ts --trace off`로 개발 서버의 관련 검사 18개 통과. 임시 설정은 제거했다.
- 1280×720과 390×844에서 1·2·5배속을 바꿔 가며 13회 클릭해 0년 1월부터 1년 2월까지 매번 한 달만 진행됨을 확인했다. 메뉴에서 1년을 넘긴 뒤 기본 버튼으로 2년 3월에 도달했다. 별도 시드에서 사건을 넘기면 2년 1월에서 2월로 넘어갔다.
- 단위 테스트에서 연중에 넘긴 사건의 저장·복원과 12월에 사건을 넘길 때 결산 및 만료 기록이 한 번만 발생하는지 확인했다.

## Phase 10 이후 월별 진행과 주민 관찰

2026-12-15 Windows PowerShell에서 검증했다.

- `npm run check` 종료 코드 0. Biome 98개 파일, 전체 및 엔진 타입 검사, Vitest 12개 파일 104개 테스트, Next.js 빌드, 프로덕션 Chromium 34개 통과.
- `node_modules/.bin/playwright.cmd test --config playwright.active.config.ts` 개발 서버 Chromium 34개 통과. 1280×720과 390×844에서 2월을 유지한 채 농부와 어부를 선택하고 농부의 작업 화면을 확인했다.
- 경로 8개를 각각 40ms 간격으로 900회 검사해 이동 거리가 매번 지도 단위 0.045 미만임을 확인했다. 월별 저장·복원, 이전 형식, 분기별 달력, 부지 크기 고정과 공사 역전을 검사했다.
- 개발 중 임시 Playwright 검사에서 데스크톱 Chromium 1920×1080, 기본 시드, 관찰 모드, 사건 자동 정지 해제, 5배속으로 각각 5초간 표본을 수집했다. `drawArraysInstanced` 호출 중 4ms 이내에 이어진 호출을 묶어 계산한 중앙 간격은 변경 전 약 35.9ms, 월별 진행과 그리기 변경 후 약 26.7ms였다. 작물 표현을 마무리하기 전의 단일 비교이며, 두 경우에 진행한 연도 수가 달라 렌더러 단독 성능이나 실제 화면 표시 속도를 의미하지 않는다. 임시 검사와 설정은 제거했다.

## Phase 10 이후 마을 애니메이션

2026-12-15 Windows PowerShell에서 검증했다.

- `npm run check` 종료 코드 0. Biome 97개 파일, 전체 및 엔진 타입 검사, Vitest 12개 파일 100개 테스트, Next.js 빌드, 프로덕션 Chromium 32개 통과.
- `node_modules/.bin/playwright.cmd test --config playwright.active.config.ts`로 실행 중인 개발 서버에 연결해 32개 통과. 임시 설정은 제거했다.
- 초기 동시 실행에서 관찰 검사 시간이 초과됐다. 그림자와 반복 렌더링 비용을 줄였으며, 사건 창을 통한 정지와 공사 재개를 검사하도록 시나리오를 조정했다. 최종 두 화면 크기에서 관찰과 준공, 모션 줄이기를 확인했다. 실제 모바일 기기나 GPU별 프레임 속도는 측정하지 않았다.

## Phase 10 나비효과

2026-12-15 Windows PowerShell에서 검증했다.

| 검사 | 결과 |
| --- | --- |
| `npm run check` | 종료 코드 0. Biome 92개 파일, 전체와 엔진 타입 검사, Vitest 11개 파일 96개 테스트, Next.js 프로덕션 빌드, Chromium 30개 통과 |
| `node_modules/.bin/playwright.cmd test --config playwright.active.config.ts` | 기존 개발 서버 3000번 포트에 연결하는 임시 설정으로 30개 통과. 검증 뒤 설정 파일 제거 |
| `npm.cmd test -- tests/unit/consequences.test.ts` | 11개 통과. 지연 효과 판정·승급 기여·재현, 분기와 복원, 이전 형식으로 구성한 저장 데이터 변환과 변조 거부 |
| `npm.cmd run simulate -- --report 0 next 0-2-harvest=study 13` | 8년에 기술 +4·경제 +2, 15년에 2년 연구를 원인으로 한 장인 사건 확인 |

Chromium의 데스크톱과 좁은 화면에서 선택 예고부터 두 번째 판정 예정까지 추적했다. 실제 모바일 기기와 다른 브라우저의 동작, 장기 플레이 균형은 검증 범위에 포함하지 않았다.

## Phase 09 로우폴리 3D 섬

2026-12-15 Windows PowerShell에서 검증했다. 게임 규칙과 저장 형식은 유지했다.

| 검사 | 결과 |
| --- | --- |
| `npm.cmd ls three @types/three --depth=0` | 두 패키지 모두 0.187.0 |
| `npm run check` | 종료 코드 0. Biome 86개 파일, 전체·엔진 타입 검사, Vitest, 프로덕션 빌드, Chromium E2E 통과 |
| `npm.cmd test` | 10개 파일 85개 통과. 3D 장면 검사 4개 포함 |
| 프로덕션 E2E | 28개 통과. 지도 전용 검사 6개 포함 |
| 개발 E2E | `node_modules/.bin/playwright.cmd test --config playwright.active.config.ts`로 동일한 28개 통과 |

기존 3000번 개발 서버에 연결하는 임시 설정은 검증 후 제거했다. 프로덕션은 3100번 포트에서 검사했다. Chromium 1280×720과 390×844에서 시드 12345의 첫 정착지와 시드 42를 100년 진행한 도시를 캡처했다. 도시의 인구는 450명, 기술은 82, 환경은 28이었다. 초기 캡처에서 부두가 땅에 가려지는 문제와 좁은 화면의 버튼 겹침을 수정했다.

시드 0의 연구와 배급 분기 간 전환 시 섬의 이미지가 바뀌고 복귀하면 일치했다. 좁은 화면에서 캔버스 전체 캡처 비교가 실패해 조작부와 포커스 영역을 제외하고 섬 중앙을 비교했다. 화면 크기별로 2회씩 반복 검사한 뒤 전체 검사도 통과했다.

정지 중 8개 애니메이션 프레임 동안 추가 WebGL `drawArrays` 호출이 없었다. 시드 12345의 0~100년 동안 장면의 도형 버퍼 4개 유지, 삼각형 3만 개 미만, 교체와 종료 시 해제 호출을 확인했다. WebGL 2 미지원과 실행 도중 컨텍스트 손실 모두 2D로 전환했다. 실제 GPU 메모리 사용량, 장시간 FPS, 실기기와 원격 CI는 측정하지 않았다.

## Phase 08 평행세계

2026-12-15 Windows PowerShell에서 저장 형식 1과 2, 세계 구조 3, 규칙 4, 명령 1을 확인했다.

| 검사 | 결과 |
| --- | --- |
| `npm run check` | 종료 코드 0. Biome 78개 파일, 전체·엔진 타입 검사, Vitest, 프로덕션 빌드와 Chromium E2E 통과 |
| Vitest | 9개 파일 81개 통과. 평행세계 검사 8개 포함 |
| 프로덕션 E2E | 22개 통과. 평행세계 4개, 연대기·저장 6개, 플레이 6개, 소개 6개 |
| 개발 E2E | `node_modules/.bin/playwright.cmd test --config playwright.active.config.ts`로 같은 22개 통과 |

기존 개발 서버를 유지하기 위해 개발 설정에서 별도 서버를 시작하지 않고 3000번 포트에 연결하는 임시 설정을 사용한 뒤 제거했다. 프로덕션은 3100번 포트에서 검사했다. Chromium 1280×720과 390×844에서 분기와 비교 화면을 확인했다. 데스크톱 비교 창이 기존 대화상자 너비로 제한되던 문제를 수정하고 다시 캡처했다.

시드 0의 2년째 농법 연구와 배급을 비교했다. 배급 쪽의 기술은 3 낮고 민심은 10 높았다. 두 세계에서 똑같이 연구하고 1,000년까지 진행한 경우 세계와 연대기가 일치했다. 세 세계 파일의 복원, 비활성 세계 변조 거부와 부모 관계 검증도 통과했다. 처음에 중첩 분기 테스트가 같은 해에 시작한 가까운 부모를 건너뛰고 원본을 기대해 실패했다. 분기 연도 경계를 확인하고 같은 해와 더 이른 해를 구분해 검사했다.

실제 모바일 기기와 원격 CI, 저장 한도 부근의 성능은 검사하지 않았다.

## Phase 07 연대기와 저장

2026-12-15 Windows PowerShell에서 저장 형식 1, 세계 구조 3, 규칙 4, 명령 1을 확인했다.

| 검사 | 결과 |
| --- | --- |
| `npm run check` | 종료 코드 0. Biome 72개 파일, 전체·엔진 타입 검사, Vitest, 프로덕션 빌드, Chromium E2E 통과 |
| Vitest | 8개 파일 73개 통과. 연대기와 저장 검사 6개 포함 |
| 프로덕션 E2E | 18개 통과. 연대기·저장 6개, 플레이 6개, 소개 6개 |
| 개발 E2E | `node_modules/.bin/playwright.cmd test --config playwright.active.config.ts`로 같은 18개 통과 |

기존 개발 서버를 유지하기 위해 개발 설정에서 서버 시작을 생략하고 대상을 `http://127.0.0.1:3000`으로 바꾼 임시 설정을 사용한 뒤 제거했다. 프로덕션은 기본 3100 포트에서 검사했다. Chromium 1280×720과 390×844에서 연대기와 저장 화면을 캡처해 확인했다.

시드 0에서 연구를 선택하고 5년째 장터 사건을 보류한 채 저장했다. 불러온 세계와 원본에서 같은 연구소 선택 후 1,000년까지 진행한 저장 문자열이 일치했다. 저장 변조·잘림·미지원 버전 거부, 다른 탭에서 바뀐 슬롯 보호, 저장소 접근 차단 시 파일 다운로드도 확인했다. 터미널 색상 설정 경고가 있었고 실제 모바일 기기, 원격 CI, 최대 용량에서의 성능은 검사하지 않았다.

## Phase 06 브라우저 플레이

2026-12-15 Windows PowerShell에서 검증했다. 엔진 규칙과 저장 형식은 변경하지 않았다.

| 검사                   | 결과                                                                                        |
| ---------------------- | ------------------------------------------------------------------------------------------- |
| `npm run check`        | 종료 코드 0. Biome 64개 파일, 전체·엔진 타입 검사, Vitest, 프로덕션 빌드, Chromium E2E 통과 |
| Vitest                 | 7개 파일 67개 통과. 세션 검사 4개 포함                                                      |
| 프로덕션 E2E           | 플레이 6개, 소개 6개 통과                                                                   |
| `npm run test:e2e:dev` | 개발 서버에서도 같은 12개 통과                                                              |

시드 0에서 2년째 연구, 5년째 농업 연구소 건립을 실행했다. 1·2·5배속으로 1,000년까지 진행한 세션의 세계 전체가 일치했다. 중복 선택 및 이전 세계의 타이머 호출이 무시되는지 확인했다.

1280×720 및 390×844 Chromium 화면을 캡처해 지도, 조작부와 사건 선택창을 확인했다. 초기 검사에서 Next.js의 경로 알림과 시드 오류 알림을 동시에 찾던 테스트를 대화상자 안으로 한정했다. 개발 표시가 좁은 화면의 조작부에 겹치지 않도록 유휴 표시를 껐다. 터미널 색상 설정 경고가 있었으며 원격 CI와 실제 모바일 기기 검사는 수행하지 않았다.

## Phase 05 문명 특성과 상태 효과

2026-12-15 Windows PowerShell에서 세계 형식 3, 규칙 4, 명령 1을 검증했다.

| 검사                                                                                  | 결과                                                                                                                 |
| ------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `npm run check`                                                                       | 종료 코드 0. Biome 54개 파일, 전체·엔진 타입 검사, 단위 테스트, 프로덕션 빌드와 E2E 통과                             |
| Vitest                                                                                | 6개 파일 63개 통과. 특성과 상태 효과 검사 13개 포함                                                                  |
| 프로덕션 E2E 및 `npm run test:e2e:dev`                                                | Chromium 데스크톱과 좁은 화면 각 3개씩, 서버별 6개 통과                                                              |
| `npm.cmd run simulate -- --report 0 next 0-2-harvest=study next 0-5-market=academy 5` | 10년째 기술 26, 식량 232. 연구소 선택으로 혁신기 종료 연도 7에서 10으로 갱신. 마지막 결산 뒤 특성 2개, 상태 효과 0개 |

시드 0~99에서 개입 없이 1,000년씩 진행한 결과다. 연말마다 발생한 사건을 합산했다.

| 규칙 |  가뭄 | 장터 청원 |  영토 |  풍작 | 주민 갈등 |
| ---- | ----: | --------: | ----: | ----: | --------: |
| 3    | 7,155 |     6,082 | 4,582 | 2,308 |       651 |
| 4    | 6,936 |     5,687 | 4,301 | 2,347 |     1,820 |

규칙 4에서 식량 부족이 유지된 연도는 총 14,632년, 시민 불만은 12,426년이었다. 한 세계에서 두 효과가 함께 유지될 수 있다. 1,000년째에는 여전히 100개 세계 모두 도시 시대였다.

같은 시드와 기간에 매 사건마다 가능한 선택지 중 `(시드 + 연도) % 선택지 수` 번째(0부터 시작)를 골라 별도로 실행했다. 농업 연구소 221회, 곡물 장터 184회를 선택했다. 이 방식으로는 시민 불만이 관찰되지 않아 선택 방식에 따른 차이를 더 살펴볼 필요가 있다.

브라우저 검사는 소개 화면에 한정했다. 서버에서 터미널 색상 옵션 충돌 경고가 있었고 원격 CI는 실행하지 않았다.

## Phase 04 연말 사건과 선택

2026-12-15 Windows PowerShell에서 세계 형식 2, 규칙 3, 명령 1을 검증했다.

| 검사                                                        | 결과                                                                                                        |
| ----------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `npm run check`                                             | 종료 코드 0. Biome 51개 파일, 전체·엔진 타입 검사, 단위 테스트, 프로덕션 빌드 및 E2E 통과                   |
| Vitest                                                      | 5개 파일 50개 통과. 사건·행동 검사 11개 포함                                                                |
| 프로덕션 E2E 및 `npm run test:e2e:dev`                      | Chromium 데스크톱과 좁은 화면에서 각각 3개씩, 서버별 6개 통과                                               |
| `npm.cmd run simulate -- --report 0 next 0-2-harvest=study` | 2년째 곡식 판매와 연구 후 식량 147, 재정 45, 기술 15. 수정 번호 3                                           |
| 컴파일한 CLI                                                | 시드 0에서 next와 2년 진행의 JSON이 일치했다. 같은 선택을 다시 보내면 STALE_EVENT와 종료 코드 1을 반환했다. |

시드 12345의 58년째 영토 사건에서 확장·보호·이용권 조정을 실행하고 42년을 더 진행했다. 100년째 인구는 각각 614·450·280명이었다. 세 경우 모두 58년을 3+55년으로, 이후 42년을 5+37년으로 나눠도 전체 보고서가 일치했다.

시드 0~99에서 개입 없이 각각 1,000년간 매년 사건을 집계했다. 가뭄 7,155회, 장터 청원 6,082회, 영토 4,582회, 풍작 2,308회, 주민 갈등 651회였다. 실행 가능한 선택지 수는 2개인 경우 46회, 3개 13,426회, 4개 7,306회였다. 특정 표본에서 관찰한 빈도이며 목표 확률로 확정하지 않았다.

브라우저 검사는 소개 화면에 한정했다. 서버의 터미널 색상 옵션 충돌 경고가 있었으며 원격 CI는 실행하지 않았다.

## Phase 03 연간 결산과 시대 전환

2026-12-15 Windows PowerShell, Node v22.12.0, npm 10.9.0에서 규칙 버전 2를 검증했다.

| 검사                                         | 결과                                                                                             |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `npm.cmd run simulate -- --report 12345 100` | 농경 시대, 인구 280, 식량 235, 재정 331. 100년째 수확 274, 부패 16, 소비 280, 세입 50, 유지비 48 |
| 컴파일한 CLI의 결산 비교                     | 시드 12345에서 100년과 1·73·2·24년으로 나눈 결과가 마지막 해 결산까지 일치                       |
| `npm run check`                              | 종료 코드 0. Biome 46개 파일 검사, 앱·엔진 타입 검사, Vitest, 프로덕션 빌드와 E2E 통과           |
| Vitest                                       | 4개 파일 39개 통과. 500년간 매년 수지 대조, 시드 0·12345·4294967295 각각 100,000년 진행 포함     |
| 프로덕션 E2E 및 `npm run test:e2e:dev`       | Chromium 데스크톱·좁은 화면 각 3개씩, 서버별 6개 통과                                            |

시드 0~99에서 각각 `createWorld`로 시작해 `step`을 1,000회 실행했다. 아래는 연도별 세계 수다.

| 경과 연도 | 정착 | 농경 | 도시 |
| --------: | ---: | ---: | ---: |
|        50 |    2 |   74 |   24 |
|       100 |    0 |   47 |   53 |
|       250 |    0 |   15 |   85 |
|     1,000 |    0 |    0 |  100 |

1,000년째 인구는 427~450명, 기술은 82~83, 재정은 185~301이었다. 이 표본에서는 장기적으로 발전 경로가 비슷해진다. 사건과 플레이어 개입을 추가한 뒤 같은 시드로 다시 비교할 필요가 있다.

PowerShell에서 `npm run simulate -- --report 12345 100`은 옵션이 빠져 세계만 출력했다. `npm.cmd`로 실행해 결산까지 확인했다. 브라우저 검사는 소개 화면만 다뤘다. 서버에 터미널 색상 옵션 충돌 경고가 있었고 원격 CI는 실행하지 않았다.

## Phase 02 독립 엔진

2026-12-15 Windows PowerShell, Node v22.12.0, npm 10.9.0에서 검증했다.

| 검사                                   | 결과                                                                                        |
| -------------------------------------- | ------------------------------------------------------------------------------------------- |
| `npm run simulate -- 12345 100`        | 정착 시대, tick 100, revision 100, 식량 160, 맑음, rngState 2136131543                      |
| 컴파일한 CLI의 출력 비교               | 시드 12345에서 100틱과 1·73·2·24틱의 전체 JSON 문자열이 일치                                |
| CLI 입력 거부                          | 0틱 및 시드 4294967296을 각각 종료 코드 1로 거부                                            |
| `npm run check`                        | 종료 코드 0. Biome 41개 파일 검사, 앱·엔진 타입 검사, 단위 테스트, 프로덕션 빌드와 E2E 통과 |
| Vitest                                 | 3개 파일에서 29개 통과. 기존 4개와 시뮬레이션 25개                                          |
| 프로덕션 E2E 및 `npm run test:e2e:dev` | Chromium에서 데스크톱·좁은 화면 각 3개씩, 서버별 6개 통과                                   |

시드 0, 12345, 4294967295에서 각각 100,000틱을 실행했다. 단일 틱과 여러 크기의 묶음 실행, 시간 진행과 이름 변경을 섞은 명령 재현, 정상 상태의 JSON 왕복 후 진행, 중복 명령 거부, 원본 격리를 확인했다.

Phase 02 당시에는 날씨만 매 틱 갱신됐다. 이 검사는 경제·인구의 장기 균형, 실제 배속 UI, 외부 저장 파일 검증이나 분기 기능을 다루지 않았다. 브라우저 테스트는 소개 화면을 검증했다. 서버 로그에 터미널 색상 옵션 충돌 경고가 있었고 브라우저 오류는 없었다. 원격 CI는 실행하지 않았다.

## Phase 00 / 01 당시 검증 기록

검증일: 2026-12-15. Windows PowerShell / Node v22.12.0 / npm 10.9.0.

아래 내용은 Phase 02 착수 전의 개발 환경 검증 결과다.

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
