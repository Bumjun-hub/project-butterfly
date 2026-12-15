import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { describeCivilization, getPendingEvent, type Resolution } from "@/engine";
import { CORE_STATS, RESOURCES } from "@/engine/catalog";
import { EFFECTS, TRAITS } from "@/engine/civilization";
import { Icon } from "./Icon";
import type { GameSession } from "./session";

const quantities = [...CORE_STATS, ...RESOURCES];
function label(key: string) {
  return quantities.find(({ id }) => id === key)?.label ?? key;
}
const headings = {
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
            같은 시드와 같은 선택으로 같은 세계를 재현할 수 있어요. 새 세계를 만들면 현재 진행
            상황은 사라져요.
          </p>
        </>
      )}
      <button type="submit" className="primary">
        {fresh ? "세계 생성" : "이름 변경"}
      </button>
    </form>
  );
}

function Changes({ value }: { value: Resolution["civilization"] }) {
  const lines = [
    ...value.gained.map((id) => `${TRAITS[id].name} 획득`),
    ...Object.entries(EFFECTS).flatMap(([id, effect]) => {
      const end = value.applied[id as keyof typeof EFFECTS];
      return end === undefined ? [] : [effect.name + (end === null ? " 발생" : ` · ${end}년까지`)];
    }),
    ...value.ended.map((id) => `${EFFECTS[id].name} 해제`),
  ];
  return lines.length ? <span className="awards">{lines.join(" · ")}</span> : null;
}

function Event({ game }: { game: GameSession }) {
  const event = getPendingEvent(game.world);
  if (!event) return null;
  return (
    <>
      <p>{event.description}</p>
      <div className="choices">
        {event.choices.map((choice) => (
          <button
            type="button"
            key={choice.id}
            onClick={() => game.choose(game.world, event.eventId, choice.id)}
          >
            <strong>{choice.title}</strong>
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
                      ? "↑"
                      : "↓"}
                </span>
              ))}
            </span>
            <Changes value={choice.civilization} />
            <span className="risk">{choice.risk}</span>
          </button>
        ))}
      </div>
      <button type="button" className="subtle" onClick={() => game.advance("skip")}>
        개입하지 않고 1년 진행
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
    </>
  );
}

function Contents({ game }: { game: GameSession }) {
  const { decision, world } = game;
  switch (game.panel) {
    case "create":
    case "rename":
      return <Configure game={game} />;
    case "event":
      return <Event game={game} />;
    case "result":
      return (
        decision && (
          <>
            <p>{decision.title}</p>
            <h3>{decision.choice}</h3>
            <div className="deltas">
              {Object.entries(decision.resolution.changes).map(([key, value]) => (
                <span className={value > 0 ? "positive" : "negative"} key={key}>
                  {label(key)} {value > 0 ? "+" : ""}
                  {value}
                </span>
              ))}
            </div>
            <Changes value={decision.resolution.civilization} />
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
            재생 버튼이나 스페이스바로 시간을 시작하고 멈춰요. 1배속에서는 약 1초에 1년이 흘러요.
            ‘다음 사건’은 최대 100년 동안 다음 결정을 찾아요.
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
            끄면 자동 진행 중에 선택하지 않은 사건은 이듬해 사라져요. 창을 닫거나 다른 탭으로
            이동하면 시간이 멈춰요.
          </p>
          <h3>문명의 성장</h3>
          <p>
            식량을 비축하고 기술과 경제, 안정, 인구와 재정을 함께 키우세요. 조건을 갖춘 세계는 농경
            시대를 거쳐 도시 시대로 발전해요.
          </p>
          <h3>저장 안내</h3>
          <p>아직 저장 기능이 없어 새로고침하면 초기화돼요. 시드와 선택 순서를 기록해 두세요.</p>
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
      return (
        <>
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

export function Panel({ game }: { game: GameSession }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = dialog.current;
    node?.showModal();
    return () => node?.close();
  }, []);
  const { panel, world } = game;
  if (!panel) return null;
  const year = panel === "result" ? game.decision?.year : world.tick;
  return (
    <dialog
      className="world-panel"
      ref={dialog}
      aria-labelledby="panel-title"
      onCancel={(e) => {
        e.preventDefault();
        game.open(null);
      }}
    >
      <div className="panel-head">
        <div className="age">
          <i />
          {year}년 · {headings[panel]}
        </div>
        <button type="button" aria-label="닫기" onClick={() => game.open(null)}>
          <Icon name="close" />
        </button>
      </div>
      <h2 id="panel-title">
        {panel === "event" ? getPendingEvent(world)?.title : headings[panel]}
      </h2>
      <Contents game={game} />
      {game.error && <p role="alert">{game.error}</p>}
    </dialog>
  );
}
