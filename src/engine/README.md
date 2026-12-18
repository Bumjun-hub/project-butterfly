# 플랫폼 독립 엔진 경계

같은 초기 상태에서 같은 명령을 적용하면 새 세계의 모든 필드가 일치합니다. 다음은 TypeScript에서 단일 틱, 이름 변경, 여러 틱 진행을 조합하는 예입니다.

```ts
import { COMMAND_VERSION, createWorld, executeCommand, step } from "@/engine";

const initial = createWorld(12345);
const first = step(initial);
const renamed = executeCommand(first, {
  version: COMMAND_VERSION,
  type: "RENAME_WORLD",
  expectedRevision: first.revision,
  name: "나래",
});
if (!renamed.ok) throw new Error(renamed.error);

const result = executeCommand(renamed.world, {
  version: COMMAND_VERSION,
  type: "ADVANCE",
  expectedRevision: renamed.world.revision,
  ticks: 99,
});
if (!result.ok) throw new Error(result.error);
// result.world.tick === 100, result.world.revision === 101
// result.lastYear?.harvest === 274
```

`createWorld`는 범위 밖의 시드를, `step`은 진행할 수 없는 상태를 `RangeError`로 알립니다. 외부 명령에는 `executeCommand`를 사용하세요. 실패하면 `{ ok: false, error }`를 반환하며 입력과 난수 상태가 그대로 유지됩니다. 같은 세계에서 지난 revision으로 보낸 명령은 거부됩니다.

## 연대기와 저장

`root(beginning(seed))`로 단일 세계에서 시작합니다. `fork(current, eventId)`는 현재 세계를 보존하고 새 분기를 활성화합니다. `branches(current)`로 생성 순서대로 조회하고 `checkout(current, id)`로 전환합니다. `diff(current, other)`는 현재 값에서 비교 대상 값을 뺀 수치, 공통·고유 특성, 연도별 기록 차이를 반환합니다. 직접 복원할 때는 분기점을 보호하는 `restoreBranch`를 사용합니다. 저장 시 활성 세계와 나머지 분기가 포함된 `Multiverse` 전체를 전달하세요.

`beginning(seed)`로 시작해 `record(current, intent)`가 반환한 세계, 결산, 마지막 결정과 새 기록을 보관하세요. `ADVANCE`는 한 해씩 처리합니다. `rewind(history, eventId)`는 해당 사건을 다시 제시하는 별도 상태를 반환합니다. `encodeSave(timeline)`은 저장 문자열을 생성하고 한도를 넘으면 `RangeError`를 던집니다. `decodeSave(text)`가 성공할 때만 반환된 `timeline`을 사용하세요. 파일 읽기와 저장 공간 관리는 브라우저가 담당합니다.

규칙 버전 6의 1틱은 1년입니다. `ADVANCE` 결과의 `lastYear`는 마지막 한 해의 결산입니다. 연초 시대와 수용력, 수확·부패·소비·부족·초과분, 출생·사망, 세입·지출·미지급·금고 초과분을 담습니다. 건물이 있으면 `lastYear.work`에 건물별 근무 상태와 기여량이 담깁니다. `workplaces.ts`에서 건물과 선택의 관계, 인력 배치, 효과를 관리합니다. 이름 변경과 선택은 시간을 진행하지 않아 `lastYear`가 `null`입니다. `step`은 세계만 반환합니다. 해마다 결산이 필요하면 `ADVANCE`를 1틱씩 호출하세요.

선택 전후의 `scheduled`에서 지연 효과의 원인 ID와 판정 연도를 확인하세요. `ADVANCE`의 `impacts`는 요청한 모든 해의 지연 효과 결과입니다. `getPendingEvent(world)?.cause`로 후속 사건의 원인을 얻고 `causePath(causeGraph(history), cause.id)`로 현재 세계의 첫 결정부터 추적할 수 있습니다.

## 연말에 선택하기

```ts
import { COMMAND_VERSION, createWorld, executeCommand, getPendingEvent, step } from "@/engine";

const world = step(step(createWorld(0)));
const event = getPendingEvent(world);
if (event?.choices.some((choice) => choice.id === "study")) {
  const result = executeCommand(world, {
    version: COMMAND_VERSION,
    type: "CHOOSE",
    expectedRevision: world.revision,
    eventId: event.eventId,
    choiceId: "study",
  });
  if (!result.ok) throw new Error(result.error);
  // result.resolution?.changes.technology === 3
  // result.world.traits.includes("scholars") === true
  // result.world.effects.innovation === 7
  // result.world.pendingEvent === null
}
```

미리보기에는 실행 가능한 선택지만 포함됩니다. 다음 해로 진행하면 기존 사건은 만료됩니다. 이름 변경은 사건을 유지합니다. 현재 수정 번호를 사용해도 해결하거나 만료된 사건은 `STALE_EVENT`, 실행할 수 없는 선택은 `INVALID_CHOICE`로 거부합니다.

## 특성과 효과 읽기

`describeCivilization(world)`는 특성과 효과의 이름, 설명, 활성 여부와 남은 기간을 반환합니다. `world.effects`의 숫자는 마지막 적용 연도이고 조건형은 `null`입니다. 억제 중인 효과도 만료 전까지 남아 있으므로 표시할 때는 `active`를 확인하세요.

선택지와 선택 결과의 `civilization`에는 새 특성(`gained`), 부여·갱신한 효과(`applied`), 해제한 효과(`ended`)가 담깁니다. 세계의 현재 목록은 `world.traits`와 `world.effects`에 있습니다.

엔진에는 DOM, React, Node.js 의존성이 없습니다. ES 전용 타입 검사는 `npm run typecheck`에 포함됩니다. 터미널 입출력은 [실행 스크립트](../../scripts/simulate.ts)에서 담당합니다. 자세한 내용은 [아키텍처](../../docs/ARCHITECTURE.md)와 [규칙](../../docs/GAME_RULES.md)을 참고하세요.
