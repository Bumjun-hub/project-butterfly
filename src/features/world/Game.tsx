"use client";
import { useEffect, useRef, useState, useMemo } from "react";
import { useStore } from "zustand";
import { CIVILIZATION_AGES, CORE_STATS, RESOURCES } from "@/engine/catalog";
import { describeCivilization, getPendingEvent } from "@/engine";
import { paintIsland } from "@/rendering/island";
import { landscape, occupations } from "@/rendering/landscape";
import type { mountIsland, View } from "@/rendering/diorama";
import { Butterfly, Icon } from "./Icon";
import { createSession, type GameSession, SPEEDS } from "./session";
import { Panel } from "./Panel";
import { Outcome } from "./Outcome";
import "./game.css";

const homeAngle = -12;
function Island({ game }: { game: GameSession }) {
  const { world, running, panel, mapGeneration } = game;
  const [returnZoom, saveZoom] = useState<number | null>(null);
  const watching = returnZoom !== null;
  const [selected, select] = useState<number | null>(null);
  const [task, onTask] = useState("");
  const plan = useMemo(() => landscape(world), [world]);
  const focus = watching && selected !== null && selected < plan.village.homes ? selected : null;
  const canvas = useRef<HTMLCanvasElement>(null);
  const [zoom, setZoom] = useState(1);
  const [angle, setAngle] = useState(homeAngle);
  const [dragging, setDragging] = useState(false);
  const drag = useRef<{ x: number; start: number; id: number } | null>(null);
  const [flat, setFlat] = useState(false);
  const [motion, setMotion] = useState<View["motion"]>("reduced");
  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setMotion(preference.matches ? "reduced" : "normal");
    sync();
    preference.addEventListener("change", sync);
    return () => preference.removeEventListener("change", sync);
  }, []);
  const showMotion = motion !== "normal" && (watching || running);
  const renderer = useRef<ReturnType<typeof mountIsland>>(null);
  const current = useMemo<View>(
    () => ({
      plan,
      month: game.month,
      focus,
      onTask,
      zoom,
      angle,
      dragging,
      live: running || watching,
      motion,
      blocked: panel !== null,
      generation: mapGeneration,
      tick: world.tick,
    }),
    [
      world.tick,
      plan,
      game.month,
      focus,
      zoom,
      angle,
      dragging,
      running,
      watching,
      motion,
      panel,
      mapGeneration,
    ],
  );
  const view = useRef<View>(current);
  useEffect(() => {
    view.current = current;
    renderer.current?.update(view.current);
  }, [current]);
  useEffect(() => {
    const node = canvas.current;
    if (!node || flat) return;
    let active = true;
    function fallback() {
      if (active) setFlat(true);
    }
    node.addEventListener("webglcontextlost", fallback);
    import("@/rendering/diorama")
      .then(({ mountIsland }) => {
        if (!active) return;
        renderer.current = mountIsland(node, view.current);
        if (!renderer.current) fallback();
      })
      .catch(fallback);
    return () => {
      active = false;
      node.removeEventListener("webglcontextlost", fallback);
      renderer.current?.dispose();
      renderer.current = null;
    };
  }, [flat]);
  useEffect(() => {
    if (!flat) return;
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    paintIsland(ctx, world);
  }, [world, flat]);
  function reset() {
    saveZoom(null);
    setZoom(1);
    setAngle(homeAngle + 360 * Math.round((angle - homeAngle) / 360));
  }
  return (
    <div className="chart">
      <canvas
        key={flat ? "flat" : "model"}
        className={flat ? "flat-map" : "model-map"}
        data-view={flat ? "2d" : undefined}
        data-zoom={zoom}
        data-close={!flat && (zoom > 1.25 || focus !== null) ? "true" : undefined}
        data-angle={flat ? 0 : angle}
        width="2000"
        height="1400"
        ref={canvas}
        style={flat ? { transform: `scale(${zoom})` } : undefined}
        onPointerDown={(e) => {
          if (flat || !e.isPrimary || e.button !== 0) return;
          drag.current = { id: e.pointerId, x: e.clientX, start: angle };
          e.currentTarget.setPointerCapture(e.pointerId);
          setDragging(true);
        }}
        onPointerMove={(e) => {
          const active = drag.current;
          if (!flat && active?.id === e.pointerId)
            setAngle(active.start + Math.round((active.x - e.clientX) * 0.4));
        }}
        onLostPointerCapture={() => {
          drag.current = null;
          setDragging(false);
        }}
        role="img"
        aria-label={`${world.name} 섬 지도 · 인구 ${world.resources.population}명 · ${flat ? "2D" : "3D"}`}
      />
      <div className="compass" aria-hidden="true">
        <span>N</span>
        <svg
          aria-hidden="true"
          viewBox="0 0 100 100"
          fill="none"
          stroke="currentColor"
          strokeWidth=".9"
          style={{ transform: `rotate(${flat ? 0 : angle}deg)` }}
        >
          <circle cx="50" cy="50" r="37" strokeDasharray="1 3.8" />
          <circle cx="50" cy="50" r="32" />
          <path d="M12 12 50 44 88 12 56 50 88 88 50 56 12 88 44 50Z" opacity=".55" />
          <path d="M50 1 57 43 96 50 57 57 50 97 43 57 4 50 43 43Z" fill="#152c30" />
          <path
            d="M50 1 43 43 50 50 57 43ZM50 50 96 50 57 57ZM50 50 50 97 43 57ZM50 50 4 50 43 43Z"
            fill="currentColor"
          />
          <circle cx="50" cy="50" r="4" fill="#182728" />
        </svg>
      </div>
      {!flat && (
        <button
          type="button"
          className="observe"
          aria-pressed={watching}
          title="연도를 넘기지 않고 주민들의 일상을 가까이서 관찰해요"
          onClick={() => {
            if (returnZoom === null) {
              select(null);
              saveZoom(zoom);
              setZoom(Math.max(zoom, window.innerWidth <= 900 ? 2.25 : 1.75));
            } else {
              setZoom(returnZoom);
              saveZoom(null);
            }
          }}
        >
          <Icon name={watching ? "fit" : "population"} size={17} />
          {watching ? "관찰 종료" : "마을 관찰"}
        </button>
      )}
      {!flat && (watching || showMotion) && plan.village.homes > 0 && (
        <div className="watch-panel">
          {watching && (
            <fieldset aria-label="주민 따라가기">
              <button type="button" aria-pressed={focus === null} onClick={() => select(null)}>
                전체
              </button>
              {occupations
                .filter((o) => o.id < plan.village.homes)
                .map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    aria-pressed={focus === o.id}
                    onClick={() => select(o.id)}
                  >
                    {o.name}
                  </button>
                ))}
            </fieldset>
          )}
          {watching && motion !== "reduced" && (
            <span>{focus === null ? "주민을 고르면 카메라가 따라가요" : task}</span>
          )}
          {showMotion && (
            <div className="village-motion">
              {motion === "reduced" ? "동작 줄이기 적용 중" : "마을 움직임 재생 중"}
              <button
                type="button"
                onClick={() => setMotion(motion === "reduced" ? "enabled" : "reduced")}
              >
                <Icon name={motion === "reduced" ? "play" : "pause"} size={12} />
                {motion === "reduced" ? "움직임 켜기" : "움직임 끄기"}
              </button>
            </div>
          )}
        </div>
      )}
      <div className="zoom">
        {!flat && (
          <button
            type="button"
            aria-label="지도 왼쪽 회전"
            title="왼쪽 회전 · 지도에서 드래그"
            onClick={() => setAngle(angle - 45)}
          >
            <Icon name="rotateLeft" />
          </button>
        )}
        {!flat && (
          <button
            type="button"
            aria-label="지도 오른쪽 회전"
            title="오른쪽 회전 · 지도에서 드래그"
            onClick={() => setAngle(angle + 45)}
          >
            <Icon name="rotateRight" />
          </button>
        )}
        <button
          type="button"
          disabled={zoom >= (flat ? 1.75 : 2.75)}
          aria-label="지도 확대"
          onClick={() => setZoom(zoom + 0.25)}
        >
          <Icon name="plus" />
        </button>
        <button
          type="button"
          aria-label="지도 원래 크기"
          title="방향과 크기 초기화"
          onClick={reset}
        >
          <Icon name="fit" size={16} />
        </button>
        <button
          type="button"
          disabled={zoom <= 0.75}
          aria-label="지도 축소"
          onClick={() => setZoom(zoom - 0.25)}
        >
          <Icon name="minus" />
        </button>
      </div>
    </div>
  );
}

function Overview({ game }: { game: GameSession }) {
  const { world, open } = game;
  const civilization = describeCivilization(world);
  const count = civilization.traits.length + civilization.effects.length;
  return (
    <aside className="overview" aria-label="문명 현황">
      <div className="world-title">
        <div className="age">
          <i />
          {CIVILIZATION_AGES.find((a) => a.id === world.age)?.label}
          {game.others.length > 0 && <span> · {game.id === 0 ? "원본" : `분기 ${game.id}`}</span>}
        </div>
        <div className="name-line">
          <h1 title={world.name}>{world.name}</h1>
          <button type="button" aria-label="세계 이름 변경" onClick={() => open("rename")}>
            <Icon name="edit" size={15} />
          </button>
        </div>
        <div className="seed">
          SEED &nbsp;{world.seed}
          <i />
          <Icon name={world.weather === "rain" ? "rain" : "sun"} size={16} />
          {world.weather === "rain" ? "비" : "맑음"}
        </div>
      </div>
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
        </div>
      </div>
    </aside>
  );
}

function DecisionNotice({ game }: { game: GameSession }) {
  const { decision } = game;
  const [expanded, setExpanded] = useState(
    () => game.running && decision?.year === game.world.tick,
  );
  useEffect(() => {
    if (!expanded) return;
    const timer = window.setTimeout(() => setExpanded(false), 6000);
    return () => window.clearTimeout(timer);
  }, [expanded]);
  if (!decision) return null;
  return (
    <button type="button" className="notice recap" onClick={() => game.open("result")}>
      <Icon name="sparkle" size={17} />
      <span>
        <strong>
          {decision.year}년 · {decision.choice}
        </strong>
        {expanded && <Outcome resolution={decision.resolution} />}
      </span>
      <span className="recap-link">
        결과 보기
        <Icon name="arrow" size={15} />
      </span>
    </button>
  );
}

function Clock({ game }: { game: GameSession }) {
  const { world, running, speed, toggle, advance, setSpeed, open, decision } = game;
  const pending = getPendingEvent(world);
  return (
    <section className="clock" aria-label="시간 조작">
      <div aria-live="polite" aria-atomic="true">
        {pending ? (
          <button type="button" className="notice" onClick={() => open("event")}>
            <Icon name="sparkle" />
            {pending.title} · 선택하기
            <Icon name="arrow" />
          </button>
        ) : decision ? (
          <DecisionNotice
            key={`${game.mapGeneration}-${decision.resolution.eventId}`}
            game={game}
          />
        ) : null}
      </div>
      {!game.panel && game.error && <p role="alert">{game.error}</p>}
      <div className="timeline">
        <div className="date">
          <div className="calendar">
            <strong>
              {world.tick}
              <small>년</small>
            </strong>
            <b>{game.month + 1}월</b>
          </div>
          <span>{running ? "진행 중" : "일시정지"}</span>
        </div>
        <button
          type="button"
          className="play"
          aria-label={running ? "일시정지" : "자동 진행"}
          title="진행 / 정지 (Space)"
          onClick={toggle}
        >
          <Icon name={running ? "pause" : "play"} size={21} />
        </button>
        <div className="rates">
          {SPEEDS.map((rate) => (
            <button
              type="button"
              key={rate}
              aria-pressed={speed === rate}
              aria-label={`${rate}배속`}
              onClick={() => setSpeed(rate)}
            >
              {rate}×
            </button>
          ))}
        </div>
        <div className="steps">
          <div className="month-step">
            <button type="button" onClick={() => advance()} disabled={running}>
              <Icon name="step" size={16} />
              1개월 진행
            </button>
            <details
              key={running ? "active" : "paused"}
              onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.open = false;
              }}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  e.currentTarget.open = false;
                  e.currentTarget.querySelector("summary")?.focus();
                }
              }}
            >
              <summary aria-label="추가 진행 옵션" title="추가 진행 옵션" />
              <button
                type="button"
                disabled={running}
                onClick={(e) => {
                  e.currentTarget.closest("details")?.removeAttribute("open");
                  advance("year");
                }}
              >
                1년 진행
              </button>
            </details>
          </div>
          <button type="button" onClick={() => advance("next")} disabled={running}>
            <Icon name="next" size={16} />
            다음 사건
          </button>
        </div>
      </div>
    </section>
  );
}

export function Game() {
  const [store] = useState(() => createSession());
  const game = useStore(store);
  const { world, running, speed, tick, open, pause, toggle, month } = game;
  useEffect(() => {
    if (!running) return;
    const timer = window.setTimeout(() => tick(world, month), 1000 / speed);
    return () => window.clearTimeout(timer);
  }, [running, speed, world, tick, month]);
  useEffect(() => {
    function hidden() {
      if (document.hidden) pause();
    }
    function key(event: KeyboardEvent) {
      if (event.code === "Space" && !event.repeat && event.target === document.body) {
        event.preventDefault();
        toggle();
      }
    }
    document.addEventListener("visibilitychange", hidden);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("visibilitychange", hidden);
      document.removeEventListener("keydown", key);
    };
  }, [pause, toggle]);
  return (
    <main className="game">
      <header className="game-bar">
        <div className="insignia">
          <Butterfly />
          <span>
            PROJECT<strong>BUTTERFLY</strong>
          </span>
        </div>
        <div className="stock">
          {RESOURCES.map(({ id, label }) => (
            <div key={id} className={`stock-item ${id}`}>
              <Icon name={id} size={24} />
              <span>{label}</span>
              <strong>{world.resources[id].toLocaleString("ko-KR")}</strong>
            </div>
          ))}
        </div>
        <div className="tools">
          <button
            type="button"
            className="archive-link"
            aria-label="평행세계"
            title="평행세계"
            onClick={() => open("branches")}
          >
            <Icon name="branch" />
            <span>평행세계</span>
          </button>
          <button
            type="button"
            className="archive-link"
            aria-label="연대기"
            title="연대기"
            onClick={() => open("history")}
          >
            <Icon name="history" />
            <span>연대기</span>
          </button>
          <button
            type="button"
            className="archive-link"
            aria-label="저장 및 불러오기"
            title="저장 및 불러오기"
            onClick={() => open("storage")}
          >
            <Icon name="save" />
            <span>저장</span>
          </button>
          <button type="button" className="new-world" onClick={() => open("create")}>
            <Icon name="plus" size={17} />새 세계
          </button>
          <button type="button" aria-label="플레이 도움말" onClick={() => open("guide")}>
            <Icon name="guide" size={22} />
          </button>
        </div>
      </header>
      <div className={`seascape ${world.weather}`}>
        <Island game={game} />
        <Overview game={game} />
        <Clock game={game} />
      </div>
      {game.panel && <Panel key={game.panel} game={game} />}
    </main>
  );
}
