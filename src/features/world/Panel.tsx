import { WORKPLACES, type Landmark } from "@/engine/workplaces";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { EventLandscape } from "./EventLandscape";
import { CONSEQUENCES, describeCivilization, getPendingEvent } from "@/engine";
import { CORE_STATS } from "@/engine/catalog";
import { builtLandmarks, buildingsFor, landmarks } from "@/rendering/landmarks";
import { Changes, label, Outcome } from "./Outcome";
import { Butterfly, Icon } from "./Icon";
import { History, Storage } from "./Archive";
import { NewsLog, type NewsItem } from "./VillageNews";
import { Worlds } from "./Worlds";
import type { GameSession } from "./session";

const headings = {
  menu: "게임 메뉴",
  news: "마을 소식",
  branches: "두 마을 비교",
  history: "문명 연대기",
  storage: "저장 및 불러오기",
  create: "새 세계 만들기",
  rename: "세계 이름 변경",
  guide: "플레이 도움말",
  ledger: "연간 결산",
  civilization: "특성과 효과",
  stats: "문명 지표",
  event: "연말 사건",
  result: "선택 결과",
};
function Configure({ game }: { game: GameSession }) {
  const fresh = game.panel === "create";
  const [name, setName] = useState(fresh ? "첫 정착지" : game.world.name);
  const [seed, setSeed] = useState("0");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        game.configure(name, fresh ? seed : undefined);
      }}
    >
      <label>
        세계 이름
        <input value={name} onChange={(e) => setName(e.target.value)} required />
      </label>
      {fresh && (
        <>
          <label htmlFor="world-seed">세계 시드</label>
          <div className="seed-input">
            <input
              id="world-seed"
              inputMode="numeric"
              value={seed}
              onChange={(e) => setSeed(e.target.value)}
              required
            />
            <button
              type="button"
              aria-label="무작위 시드"
              onClick={() => setSeed(String(crypto.getRandomValues(new Uint32Array(1))[0]))}
            >
              <Icon name="dice" size={24} />
            </button>
          </div>
          <p>
            새 세계를 만들면 저장하지 않은 모든 평행세계가 사라져요. 저장한 세계는 그대로 남아요.
          </p>
        </>
      )}
      <button type="submit" className="primary">
        {fresh ? "세계 생성" : "이름 변경"}
      </button>
    </form>
  );
}

export function output(id: Landmark, actual?: number) {
  const { target, amount } = WORKPLACES[id];
  if (target === "preserved")
    return actual === undefined ? `식량 손실 최대 ${amount} 감소` : `식량 손실 ${actual} 감소`;
  const labels = {
    harvest: "수확",
    revenue: "세입",
    researchLimit: "기술 연구 한도",
    stability: "안정 목표",
    security: "안보 목표",
    environment: "환경 목표",
    economy: "경제 목표",
  };
  return `${labels[target]} +${actual ?? amount}`;
}

type Choose = (eventId: string, choiceId: string, art: HTMLImageElement | null) => void;

function ReturnToParent({ game }: { game: GameSession }) {
  const parent = game.forkPoint?.parentId;
  if (parent === undefined) return null;
  return (
    <button type="button" className="subtle" onClick={() => game.checkout(parent)}>
      <Icon name="history" size={16} /> 원래 세계로 돌아가기
    </button>
  );
}

function WorldLinks({ game }: { game: GameSession }) {
  if (!game.others.length) return null;
  return (
    <div className="world-links">
      <button type="button" className="archive-action" onClick={() => game.open("branches")}>
        <Icon name="branch" size={16} />두 마을 비교
      </button>
      <ReturnToParent game={game} />
    </div>
  );
}

function Event({ game, choose }: { game: GameSession; choose: Choose }) {
  const event = getPendingEvent(game.world);
  if (!event) return null;
  const point = game.forkPoint;
  const parent =
    point?.eventId === event.eventId ? game.others.find((b) => b.id === point.parentId) : undefined;
  const prior = parent?.history.find(
    (entry) => entry.kind === "choice" && entry.decision.resolution.eventId === event.eventId,
  );
  const built = game.world.buildings;
  const preview = (choice: string) => {
    const additions = buildingsFor(event.definitionId, choice).filter((id) => !built.includes(id));
    return additions.map((id) => (
      <span className="echo" key={id}>
        {landmarks[id].name} 건설 · 맑은 해에 {output(id)}
      </span>
    ));
  };
  return (
    <>
      {event.cause && (
        <p className="echo">
          {event.cause.sourceTick}년 선택에서 이어진 사건 · {CONSEQUENCES[event.cause.kind].title}
        </p>
      )}
      {parent && <ReturnToParent game={game} />}
      <p>{event.description}</p>
      <p className="choice-playback">선택하면 {game.speed}배속으로 시간이 바로 흘러요.</p>
      <div className="choices">
        {event.choices.map((choice) => (
          <button
            type="button"
            key={choice.id}
            onClick={(e) => choose(event.eventId, choice.id, e.currentTarget.querySelector("img"))}
          >
            <Image
              className="choice-art"
              alt=""
              src={`/choices/${event.definitionId}-${choice.id}.webp`}
              width={80}
              height={80}
              unoptimized
              loading="eager"
              draggable={false}
            />
            <span className="choice-summary">
              <strong>
                {prior?.kind === "choice" && prior.decision.resolution.choiceId === choice.id && (
                  <small className="prior-choice">이전 선택</small>
                )}
                {choice.prompt}
              </strong>
              <span className="deltas">
                {choice.effects.map((effect) => (
                  <span
                    key={effect.target}
                    className={effect.direction === "increase" ? "positive" : "negative"}
                  >
                    {label(effect.target)}{" "}
                    {effect.cost !== undefined
                      ? `−${effect.cost}`
                      : effect.direction === "increase"
                        ? "증가"
                        : "감소"}
                  </span>
                ))}
              </span>
            </span>
            {preview(choice.id)}
            <Changes value={choice.civilization} />
            {choice.scheduled.map((s) => (
              <span className="echo" key={s.id}>
                {s.dueTick}년에 {CONSEQUENCES[s.kind].hint}
              </span>
            ))}
            <span className="risk">
              <b>주의</b> {choice.risk}
            </span>
          </button>
        ))}
      </div>
      <button type="button" className="subtle" onClick={() => game.advance("skip")}>
        개입하지 않고 1개월 진행
      </button>
    </>
  );
}

function Ledger({ game }: { game: GameSession }) {
  const y = game.year;
  if (!y) return <p>첫해를 진행하면 수확과 소비, 인구 변화, 세입과 유지비를 확인할 수 있어요.</p>;
  const rows = [
    ["수확", y.harvest],
    ["소비", y.consumed],
    ["부패", y.spoiled],
    ["식량 부족분", y.foodShortfall],
    ["창고 초과분", y.foodOverflow],
    ["연초 수용력", y.capacity],
    ["출생", y.births],
    ["사망", y.deaths],
    ["세입", y.revenue],
    ["유지비 지급", y.upkeepPaid],
    ["미지급액", y.unpaid],
    ["금고 초과분", y.treasuryOverflow],
  ] as const;
  return (
    <>
      <p>연말 사건에 개입하기 전의 기록이에요.</p>
      <dl className="ledger">
        {rows.map(([title, value]) => (
          <div key={title}>
            <dt>{title}</dt>
            <dd>{value.toLocaleString("ko-KR")}</dd>
          </div>
        ))}
      </dl>
      {y.work && (
        <>
          <h3>건물과 주민</h3>
          <dl className="ledger work-ledger">
            {y.work.map(({ building, status, amount }) => (
              <div key={building}>
                <dt>
                  {landmarks[building].name} · {landmarks[building].role}
                </dt>
                <dd>
                  {status === "rain"
                    ? "강수로 휴업"
                    : status === "vacant"
                      ? "일손 부족"
                      : output(building, amount)}
                </dd>
              </div>
            ))}
          </dl>
          <p>
            수확·부패·세입에는 위 작업이 이미 반영됐어요. 목표와 연구 한도는 지표가 변할 수 있는
            범위에 영향을 줘요.
          </p>
        </>
      )}
    </>
  );
}

function Overview({ game }: { game: GameSession }) {
  const { world, open } = game;
  const civilization = describeCivilization(world);
  const count = civilization.traits.length + civilization.effects.length;
  return (
    <>
      <p>
        {world.name} · SEED {world.seed}
      </p>
      <div className="status-board">
        <button className="section-link" type="button" onClick={() => open("stats")}>
          문명 지표
          <Icon name="guide" size={15} />
        </button>
        <div className="indicators">
          {CORE_STATS.map(({ id, label }) => (
            <div key={id} className={`indicator ${id}`}>
              <Icon name={id} size={17} />
              <span>{label}</span>
              <div className="meter">
                <i style={{ width: `${world.stats[id]}%` }} />
              </div>
              <strong>{world.stats[id]}</strong>
            </div>
          ))}
        </div>
        <WorldLinks game={game} />
        <div className="reports">
          <button type="button" onClick={() => open("civilization")}>
            <Icon name="sparkle" />
            특성과 효과 <b>{count}</b>
            <Icon name="arrow" size={16} />
          </button>
          <button type="button" onClick={() => open("ledger")}>
            <Icon name="book" />
            연간 결산
            <Icon name="arrow" size={16} />
          </button>
          <button type="button" onClick={() => open("news")}>
            <Icon name="bell" />
            마을 소식
            <Icon name="arrow" size={16} />
          </button>
          <button type="button" onClick={() => open("guide")}>
            <Icon name="guide" />
            플레이 도움말
            <Icon name="arrow" size={16} />
          </button>
          <button type="button" onClick={() => open("create")}>
            <Icon name="plus" />새 세계
            <Icon name="arrow" size={16} />
          </button>
          <details className="advanced-worlds">
            <summary>고급 메뉴</summary>
            <button type="button" onClick={() => open("branches")}>
              <Icon name="branch" />
              평행세계 관리
              <Icon name="arrow" size={16} />
            </button>
          </details>
        </div>
      </div>
    </>
  );
}

function Contents({ game, choose }: { game: GameSession; choose: Choose }) {
  const { decision, world } = game;
  switch (game.panel) {
    case "menu":
      return <Overview game={game} />;
    case "branches":
      return <Worlds game={game} />;
    case "storage":
      return <Storage game={game} />;
    case "history":
      return <History game={game} />;
    case "create":
    case "rename":
      return <Configure game={game} />;
    case "event":
      return <Event game={game} choose={choose} />;
    case "result":
      return (
        decision && (
          <>
            <p>{decision.title}</p>
            <h3>{decision.choice}</h3>
            <Outcome resolution={decision.resolution} />
            {decision.resolution.scheduled.map((s) => (
              <div key={s.id}>
                <h3>
                  {s.dueTick}년 판정 · {CONSEQUENCES[s.kind].title}
                </h3>
                <p>{CONSEQUENCES[s.kind].hint}</p>
              </div>
            ))}
            <WorldLinks game={game} />
            <button
              type="button"
              className="try-choice"
              aria-label="만약 다른 선택을 했다면?"
              aria-describedby="try-hint"
              onClick={() => game.fork(decision.resolution.eventId)}
            >
              <Butterfly />
              <span>
                만약 다른 선택을 했다면?
                <small id="try-hint">지금 마을은 그대로 두고 같은 사건에서 다시 골라요.</small>
              </span>
              <Icon name="arrow" size={17} />
            </button>
            {!!decision.resolution.scheduled.length && (
              <button type="button" className="subtle" onClick={() => game.open("history")}>
                연대기에서 나비효과 보기
              </button>
            )}
            <button type="button" className="primary" onClick={() => game.open(null)}>
              세계로 돌아가기
            </button>
          </>
        )
      );
    case "guide":
      return (
        <>
          <h3>시간의 흐름</h3>
          <p>
            재생 버튼이나 스페이스바로 시간을 시작하고 멈춰요. 1배속에서는 약 1초에 한 달이 흘러요.
            ‘1개월 진행’ 옆에 있는 화살표를 열면 한 번만 1년을 진행할 수 있어요. 12월이 지나면 한
            해의 수확·인구·재정을 정산하고 사건을 추첨해요. ‘다음 사건’은 최대 100년 동안 다음
            결정을 찾아요.
          </p>
          <label className="stop-rule">
            <input
              type="checkbox"
              checked={game.stopOnEvent}
              onChange={(e) => game.setStop(e.target.checked)}
            />
            사건 발생 시 자동 정지
          </label>
          <p>
            선택하면 현재 배속으로 시간이 바로 흘러요. 시간 조작 위의 ‘결과 보기’를 누르면 잠시
            멈추고 자세한 변화를 볼 수 있어요. 자동 정지를 끄면 보류한 사건은 이듬해 사라져요. 다른
            탭으로 이동하면 시간이 멈춰요.
          </p>
          <h3>섬 지도</h3>
          <p>
            지도를 좌우로 드래그하거나 오른쪽 나침반을 열어 방향과 배율을 바꿔 보세요. 가운데 맞춤
            버튼은 방향과 배율을 초기화해요. 인구가 늘면 집이 늘고 기술과 시대에 따라 건물 모양이
            달라져요. 환경이 나빠지면 나무가 줄어요. 3D를 사용할 수 없으면 2D 지도를 표시해요.
          </p>
          <h3>계절과 시간대</h3>
          <p>
            3월부터 봄, 6월부터 여름, 9월부터 가을, 12월부터 겨울이에요. 3D 지도에서 재생하거나
            마을을 관찰하면 약 32초마다 하루가 흘러요. 오른쪽 위 계절 버튼을 누르면 노을, 밤, 새벽,
            낮, 자동 순서로 조명을 바꿀 수 있어요. 동작 줄이기 중에도 시간대를 직접 고를 수 있어요.
          </p>
          <h3>마을 관찰</h3>
          <p>
            3D 지도에서 건물을 누르거나 나침반의 건물 둘러보기를 열면 건물 정보를 볼 수 있어요.
            건물을 세우면 왼쪽 아래에 새 직업 초상화가 생겨요. 목록을 좌우로 넘겨 전담 주민을 선택해
            보세요. 맑은 날 새벽과 낮에 일하고, 저녁이 되거나 눈과 비가 내리면 잠시 쉬어요.
          </p>
          <p>
            다리 아래를 지나 폭포로 흐르는 물결과 바람에 흔들리는 나무를 살펴보세요. 낮에는 갈매기가
            섬을 돌고 비나 눈이 오면 나무가 더 크게 흔들려요.
          </p>
          <p>
            맑은 날에는 새벽부터 일을 시작해요. 노을이 지면 농부와 어부, 물지게꾼은 모닥불에 모이고
            밤이 되면 집으로 돌아가요. 비나 눈이 오면 일을 멈추고 처마 밑으로 대피해요.
          </p>
          <p>
            강수량이 있는 해에는 겨울에 눈이, 다른 계절에는 비가 내려요. 3D 지도에서 굴뚝 연기와
            강가의 모닥불도 살펴보세요. 관찰이나 재생을 켜면 불꽃과 연기가 움직여요.
          </p>
          <p>
            농부나 어부 등 주민을 고르면 카메라가 따라가요. 밭은 달에 따라 싹이 돋고 곡식이 익어요.
            선택한 초상화를 다시 누르거나 주민 이름 옆의 닫기 버튼을 누르면 전체 마을로 돌아와요.
          </p>
          <p>
            3D 지도에서 직업 초상화나 ‘마을 관찰’을 누르면 시간이 멈춰 있어도 주민들이 오가는 모습을
            가까이서 볼 수 있어요. 자동 진행 중에도 주민이 움직이고 인구가 늘면 일꾼이 새집을
            지어요. 처음에는 날짜가 멈춘 채 마을만 움직여요. ‘움직임 끄기’를 누르면 날짜와 별개로
            마을을 멈출 수 있어요.
          </p>
          <p>
            식량을 비축하고 기술과 경제, 안정, 인구와 재정을 함께 키우세요. 조건을 갖춘 세계는 농경
            시대를 거쳐 도시 시대로 발전해요.
          </p>
          <h3>나비효과</h3>
          <p>
            선택의 여파는 몇 년 뒤 그때의 상황에 따라 달라져요. 연대기에서 ‘나비효과’를 열면 어떤
            결정이 변화를 일으켰고 어떤 사건으로 이어졌는지 볼 수 있어요.
          </p>
          <h3>평행세계</h3>
          <p>
            결과 보기에서 ‘만약 다른 선택을 했다면?’을 누르거나 연대기에서 ‘다른 선택 해보기’를 눌러
            보세요. 원래 마을은 멈추고 새 마을에서 같은 사건을 다시 만나요. 게임 메뉴에서 두 마을을
            비교하거나 원래 세계로 돌아갈 수 있어요.
          </p>
          <h3>저장 안내</h3>
          <p>
            상단의 저장 메뉴에서 이 브라우저에 저장하거나 JSON 파일을 내려받으세요. 자동 저장은 되지
            않아요. 모든 평행세계를 함께 저장해요. ‘사건으로 돌아가기’로 복원하면 현재 세계의 이후
            기록이 사라져요.
          </p>
          <Link target="_blank" rel="noopener noreferrer" href="/about">
            프로젝트 소개 열기 ↗
          </Link>
        </>
      );
    case "stats":
      return (
        <>
          {CORE_STATS.map((stat) => (
            <div className="explain" key={stat.id}>
              <h3>
                {stat.label} · {world.stats[stat.id]} / 100
              </h3>
              <p>{stat.description}</p>
            </div>
          ))}
        </>
      );
    case "ledger":
      return <Ledger game={game} />;
    case "civilization": {
      const { traits, effects } = describeCivilization(world);
      const buildings = builtLandmarks(game.history);
      return (
        <>
          {buildings.size > 0 && (
            <>
              <h3>선택으로 세운 건물 · {buildings.size}</h3>
              {Array.from(buildings, ([id, first]) => (
                <div className="explain" key={id}>
                  <strong>
                    {landmarks[id].name} · {first.year}년
                  </strong>
                  <p>{first.choice}</p>
                  <p>
                    {landmarks[id].role} · 맑은 해에 {output(id)}
                  </p>
                </div>
              ))}
            </>
          )}
          <h3>문명 특성 · {traits.length}</h3>
          {traits.length ? (
            traits.map((t) => (
              <div className="explain" key={t.id}>
                <strong>{t.name}</strong>
                <p>{t.description}</p>
              </div>
            ))
          ) : (
            <p>
              아직 얻은 특성이 없어요. 농법 연구나 숲 복원처럼 문명의 성격을 바꾸는 결정을 내려
              보세요.
            </p>
          )}
          <h3>상태 효과 · {effects.length}</h3>
          {effects.length ? (
            effects.map((e) => (
              <div className="explain" key={e.id}>
                <strong>
                  {e.name} ·{" "}
                  {e.remainingYears === null ? "조건 해제까지" : `${e.remainingYears}년 남음`}
                  {!e.active && " · 억제 중"}
                </strong>
                <p>{e.description}</p>
              </div>
            ))
          ) : (
            <p>현재 적용 중인 상태 효과가 없어요.</p>
          )}
        </>
      );
    }
    default:
      return null;
  }
}

export function Panel({
  game,
  news,
  choose,
}: {
  game: GameSession;
  news: readonly NewsItem[];
  choose: Choose;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = dialog.current;
    node?.showModal();
    return () => node?.close();
  }, []);
  const { panel, world } = game;
  if (!panel) return null;
  const pending = panel === "event" ? getPendingEvent(world) : null;
  const year = panel === "result" ? game.decision?.year : world.tick;
  return (
    <dialog
      data-panel={panel}
      className={
        panel === "branches" && game.others.length ? "world-panel parallel-panel" : "world-panel"
      }
      ref={dialog}
      aria-labelledby="panel-title"
      onCancel={(e) => {
        e.preventDefault();
        game.open(null);
      }}
    >
      {pending && <EventLandscape event={pending.definitionId} />}
      <div className="panel-head">
        <div className="age">
          <i />
          {game.others.length > 0 &&
            panel !== "branches" &&
            (game.id === 0 ? "원본 · " : `분기 ${game.id} · `)}
          {year}년 · {panel === "branches" ? `세계 ${game.others.length + 1}개` : headings[panel]}
        </div>
        <button type="button" aria-label="닫기" onClick={() => game.open(null)}>
          <Icon name="close" />
        </button>
      </div>
      <h2 id="panel-title">{panel === "event" ? pending?.title : headings[panel]}</h2>
      {panel === "news" ? <NewsLog items={news} /> : <Contents game={game} choose={choose} />}
      {game.error && <p role="alert">{game.error}</p>}
    </dialog>
  );
}
