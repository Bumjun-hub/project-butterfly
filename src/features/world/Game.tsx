"use client";
import { useEffect, useRef, useState, useMemo, useCallback } from "react";
import Image from "next/image";
import { BookOpenIcon } from "@phosphor-icons/react/dist/ssr/BookOpen";
import { GitForkIcon } from "@phosphor-icons/react/dist/ssr/GitFork";
import { FloppyDiskIcon } from "@phosphor-icons/react/dist/ssr/FloppyDisk";
import { ListIcon } from "@phosphor-icons/react/dist/ssr/List";
import { SignOutIcon } from "@phosphor-icons/react/dist/ssr/SignOut";
import { SunIcon } from "@phosphor-icons/react/dist/ssr/Sun";
import { MoonStarsIcon } from "@phosphor-icons/react/dist/ssr/MoonStars";
import { SunHorizonIcon } from "@phosphor-icons/react/dist/ssr/SunHorizon";
import { CloudRainIcon } from "@phosphor-icons/react/dist/ssr/CloudRain";
import { SnowflakeIcon } from "@phosphor-icons/react/dist/ssr/Snowflake";
import { FastForwardIcon } from "@phosphor-icons/react/dist/ssr/FastForward";
import { CaretUpIcon } from "@phosphor-icons/react/dist/ssr/CaretUp";
import { CaretDownIcon } from "@phosphor-icons/react/dist/ssr/CaretDown";
import { PauseIcon } from "@phosphor-icons/react/dist/ssr/Pause";
import { PlayIcon } from "@phosphor-icons/react/dist/ssr/Play";
import { useStore } from "zustand";
import { CIVILIZATION_AGES, RESOURCES } from "@/engine/catalog";
import { getPendingEvent, type Resolution } from "@/engine";
import { choiceImpact } from "@/rendering/choice-impact";
import { paintIsland } from "@/rendering/island";
import { landmarks, type Landmark } from "@/rendering/landmarks";
import {
  landscape,
  occupations,
  seasonOf,
  precipitation,
  lightModes,
  type LightMode,
} from "@/rendering/landscape";
import type { mountIsland, View } from "@/rendering/diorama";
import { Butterfly, Icon } from "./Icon";
import { createSession, type GameSession, SPEEDS } from "./session";
import type { Building } from "@/rendering/village";
import { ResidentCard, residentProfile } from "./ResidentCard";
import { BuildingCard } from "./BuildingCard";
import { NewsToast, useVillageNews } from "./VillageNews";
import { Panel } from "./Panel";
import { Outcome } from "./Outcome";
import "./game.css";
import "./village-news.css";

const months = Array.from({ length: 12 }, (_, month) => month);
const homeAngle = -4;
type Phase = Exclude<LightMode, "자동">;
function ResidentList({
  homes,
  buildings,
  arrivals,
  focus,
  follow,
}: {
  homes: number;
  buildings: readonly Landmark[];
  arrivals: readonly Landmark[];
  focus: View["focus"];
  follow: (id: View["focus"]) => void;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLFieldSetElement>(null);
  const [overflow, setOverflow] = useState(false);
  const [edges, setEdges] = useState({ start: true, end: false });
  const newest = buildings.at(-1);
  const atEnd = useRef(false);
  const updateEdges = useCallback(() => {
    const row = strip.current;
    if (!row) return;
    atEnd.current = row.scrollLeft + row.clientWidth >= row.scrollWidth - 1;
    setEdges({ start: row.scrollLeft < 1, end: atEnd.current });
  }, []);
  useEffect(() => {
    const container = frame.current;
    const content = list.current;
    const row = strip.current;
    if (!container || !content || !row) return;
    const resize = new ResizeObserver(() => {
      if (atEnd.current) row.scrollLeft = row.scrollWidth;
      setOverflow(content.offsetWidth > container.clientWidth + 1);
      updateEdges();
    });
    resize.observe(container);
    resize.observe(content);
    resize.observe(row);
    return () => resize.disconnect();
  }, [updateEdges]);
  useEffect(() => {
    const row = strip.current;
    if (row && newest && overflow) row.scrollLeft = row.scrollWidth;
  }, [newest, overflow]);
  function step(direction: number) {
    const row = strip.current;
    if (row) row.scrollBy({ left: direction * row.clientWidth * 0.8 });
  }
  const jobs = [
    ...occupations.filter((o) => o.id < homes),
    ...buildings.map((id) => ({ id, name: landmarks[id].role, portrait: `job-${id}` })),
  ];
  return (
    <div className="roster" ref={frame} data-jobs={buildings.length > 0}>
      {overflow && (
        <button
          type="button"
          className="browse"
          aria-label="이전 직업"
          disabled={edges.start}
          onClick={() => step(-1)}
        >
          <Icon name="arrow" size={18} />
        </button>
      )}
      <div className="roster-strip" ref={strip} onScroll={updateEdges}>
        <fieldset ref={list} aria-label="주민 따라가기">
          {jobs.map(({ id, name, portrait }) => {
            const order = typeof id === "string" ? arrivals.indexOf(id) : -1;
            return (
              <button
                type="button"
                key={id}
                aria-pressed={focus === id}
                title={typeof id === "string" ? `${name} · ${landmarks[id].name}` : name}
                onClick={() => follow(focus === id ? null : id)}
              >
                <span
                  className="portrait"
                  data-arrival={order >= 0 ? order : undefined}
                  style={order >= 0 ? { animationDelay: `${order * 170}ms` } : undefined}
                >
                  <Image
                    src={`/hud/${portrait}.webp`}
                    width={96}
                    height={96}
                    unoptimized
                    alt=""
                    draggable={false}
                  />
                </span>
                <span className="nameplate">{name}</span>
              </button>
            );
          })}
        </fieldset>
      </div>
      {overflow && (
        <button
          type="button"
          className="browse"
          aria-label="다음 직업"
          disabled={edges.end}
          onClick={() => step(1)}
        >
          <Icon name="arrow" size={18} />
        </button>
      )}
    </div>
  );
}

function Island({
  game,
  news,
  flight,
  arrivals,
  phase,
  onPhase,
}: {
  game: GameSession;
  news: ReturnType<typeof useVillageNews>;
  flight: View["flight"];
  arrivals: readonly Landmark[];
  phase: Phase;
  onPhase: (value: Phase) => void;
}) {
  const { world, running, panel, mapGeneration } = game;
  const { ready } = news;
  const [returnZoom, saveZoom] = useState<number | null>(null);
  const watching = returnZoom !== null;
  const [selected, select] = useState<View["focus"]>(null);
  const [task, onTask] = useState("");
  const [lightMode, setLightMode] = useState<LightMode>("자동");
  const nextMode = lightModes[lightModes.indexOf(lightMode) + 1] ?? "자동";
  const LightIcon = phase === "밤" ? MoonStarsIcon : phase === "낮" ? SunIcon : SunHorizonIcon;
  const plan = useMemo(() => landscape(world), [world]);
  const focus =
    !watching || selected === null
      ? null
      : typeof selected === "string"
        ? plan.village.buildings.includes(selected)
          ? selected
          : null
        : selected < plan.village.homes
          ? selected
          : null;
  const label = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [zoom, setZoom] = useState(1);
  const [angle, setAngle] = useState(homeAngle);
  const [dragging, setDragging] = useState(false);
  const drag = useRef<{ x: number; y: number; start: number; id: number; moved: boolean } | null>(
    null,
  );
  const resident = focus === null ? null : residentProfile(world.seed, focus);
  const [profileOpen, setProfileOpen] = useState(false);
  const [inspection, inspect] = useState<Building | null>(null);
  const [hovered, showName] = useState<string | null>(null);
  const hoverFrame = useRef(0);
  function hover(b: Building | null) {
    cancelAnimationFrame(hoverFrame.current);
    renderer.current?.hover(b);
    showName(b?.name ?? null);
  }
  function visit(b: Building) {
    hover(null);
    game.pause();
    inspect(b);
  }
  const [flat, setFlat] = useState(false);
  const [motion, setMotion] = useState<View["motion"]>("normal");
  // Animate the opening scene without starting the simulation. Once players take
  // control, pausing playback or leaving observation must still stop the scene.
  const [startedGeneration, setStartedGeneration] = useState<number | null>(null);
  useEffect(() => {
    if (running || watching) setStartedGeneration(mapGeneration);
  }, [running, watching, mapGeneration]);
  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setMotion(preference.matches ? "reduced" : "normal");
    if (preference.matches) setMotion("enabled");
    preference.addEventListener("change", sync);
    return () => preference.removeEventListener("change", sync);
  }, []);
  const preview = startedGeneration !== mapGeneration && world.tick === 0 && game.month === 0;
  const live = watching || running || preview;
  const renderer = useRef<ReturnType<typeof mountIsland>>(null);
  const current = useMemo<View>(
    () => ({
      plan,
      month: game.month,
      lightMode,
      onPhase,
      focus,
      inspection,
      onTask,
      onReady: ready,
      ...(flight ? { flight } : {}),
      label,
      zoom,
      angle,
      dragging,
      live,
      motion,
      blocked: panel !== null || !!inspection || profileOpen,
      generation: mapGeneration,
      tick: world.tick,
    }),
    [
      world.tick,
      ready,
      flight,
      plan,
      game.month,
      lightMode,
      onPhase,
      focus,
      inspection,
      profileOpen,
      zoom,
      angle,
      dragging,
      live,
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
      if (active) {
        onPhase("낮");
        inspect(null);
        setProfileOpen(false);
        showName(null);
        setFlat(true);
      }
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
      cancelAnimationFrame(hoverFrame.current);
      node.removeEventListener("webglcontextlost", fallback);
      renderer.current?.dispose();
      renderer.current = null;
    };
  }, [flat, onPhase]);
  useEffect(() => {
    if (!flat) return;
    ready(mapGeneration, world.buildings);
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    paintIsland(ctx, world, game.month);
  }, [world, flat, game.month, ready, mapGeneration]);
  function follow(id: View["focus"]) {
    if (!watching) saveZoom(zoom);
    select(id);
  }
  function stopWatching() {
    setZoom(returnZoom ?? zoom);
    saveZoom(null);
    select(null);
  }
  function reset() {
    saveZoom(null);
    setZoom(1);
    setAngle(homeAngle + 360 * Math.round((angle - homeAngle) / 360));
  }
  return (
    <div className="chart" data-following={focus !== null}>
      {flat ? (
        <span className="daylight">{seasonOf(game.month)}</span>
      ) : (
        <button
          type="button"
          className="daylight"
          aria-label={`시간대 변경 · ${seasonOf(game.month)} · ${phase} · ${lightMode === "자동" ? "자동" : "고정"}`}
          title={`${nextMode} 시간대로 변경`}
          onClick={() => setLightMode(nextMode)}
        >
          <LightIcon weight="fill" aria-hidden="true" />
          {seasonOf(game.month)} · {phase}
          <small>{lightMode === "자동" ? "자동" : "고정"}</small>
        </button>
      )}
      <div className="viewport">
        <canvas
          key={flat ? "flat" : "model"}
          className={flat ? "flat-map" : "model-map"}
          data-view={flat ? "2d" : undefined}
          data-zoom={zoom}
          data-angle={flat ? 0 : angle}
          width="2000"
          height="1400"
          ref={canvas}
          style={flat ? { transform: `scale(${zoom})` } : undefined}
          onPointerDown={(e) => {
            if (flat || !e.isPrimary || e.button !== 0) return;
            hover(null);
            drag.current = {
              id: e.pointerId,
              x: e.clientX,
              y: e.clientY,
              start: angle,
              moved: false,
            };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          data-building={hovered ?? undefined}
          onPointerLeave={() => hover(null)}
          onPointerMove={(e) => {
            const active = drag.current;
            if (flat || !e.isPrimary) return;
            if (!active) {
              if (e.pointerType !== "touch") {
                const { clientX, clientY } = e;
                cancelAnimationFrame(hoverFrame.current);
                hoverFrame.current = requestAnimationFrame(() =>
                  hover(renderer.current?.pick(clientX, clientY) ?? null),
                );
              }
              return;
            }
            if (active.id !== e.pointerId) return;
            if (!active.moved && Math.hypot(e.clientX - active.x, e.clientY - active.y) < 6) return;
            active.moved = true;
            setDragging(true);
            setAngle(active.start + Math.round((active.x - e.clientX) * 0.4));
          }}
          onPointerUp={(e) => {
            const active = drag.current;
            if (
              !active ||
              active.id !== e.pointerId ||
              active.moved ||
              Math.hypot(e.clientX - active.x, e.clientY - active.y) >= 6
            )
              return;
            const hit = renderer.current?.pick(e.clientX, e.clientY);
            if (hit) visit(hit);
          }}
          onPointerCancel={() => {
            drag.current = null;
            setDragging(false);
          }}
          onLostPointerCapture={() => {
            drag.current = null;
            setDragging(false);
          }}
          role="img"
          aria-label={`${world.name} 섬 지도 · 인구 ${world.resources.population}명 · ${flat ? "2D" : "3D"}`}
        />
        {!flat && (
          <div ref={label} className="tracking" hidden={focus === null || !!inspection}>
            {resident && (
              <div className="watch-panel">
                <button
                  type="button"
                  className="profile-open"
                  aria-label={`${resident.role} 주민 정보`}
                  title="주민 정보"
                  aria-haspopup="dialog"
                  onClick={() => {
                    hover(null);
                    game.pause();
                    setProfileOpen(true);
                  }}
                >
                  {resident.role}
                  <Icon name="book" size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => select(null)}
                  aria-label="전체"
                  title="전체 마을 보기"
                >
                  <Icon name="close" size={14} />
                </button>
                <span>{task}</span>
              </div>
            )}
            <CaretDownIcon weight="fill" aria-hidden="true" className="pointer" />
          </div>
        )}
      </div>
      {!flat && (
        <>
          {plan.village.homes > 0 && (
            <div className="residents">
              <ResidentList
                homes={plan.village.homes}
                buildings={plan.village.buildings}
                arrivals={arrivals}
                focus={focus}
                follow={follow}
              />
              <button
                type="button"
                className="observe"
                aria-pressed={watching}
                onClick={() => (watching ? stopWatching() : follow(null))}
              >
                {watching ? (
                  <SignOutIcon aria-hidden="true" />
                ) : (
                  <Icon name="population" size={22} />
                )}
                {watching ? "관찰 종료" : "마을 관찰"}
              </button>
            </div>
          )}
          {live && (
            <div className="village-motion">
              {motion === "reduced" && "동작 줄이기 적용 중"}
              <button
                type="button"
                onClick={() =>
                  setMotion(
                    motion !== "reduced"
                      ? "reduced"
                      : window.matchMedia("(prefers-reduced-motion: reduce)").matches
                        ? "enabled"
                        : "normal",
                  )
                }
              >
                <Icon name={motion === "reduced" ? "play" : "pause"} size={14} />
                {motion === "reduced" ? "움직임 켜기" : "움직임 끄기"}
              </button>
            </div>
          )}
        </>
      )}
      <NewsToast
        item={panel || inspection || profileOpen ? undefined : news.current}
        dismiss={news.dismiss}
        open={game.open}
      />
      {hovered && !panel && <span className="building-hint">{hovered}</span>}
      {profileOpen && resident && (
        <ResidentCard
          game={game}
          resident={resident}
          task={task}
          close={() => setProfileOpen(false)}
          visit={(id) => {
            const building = renderer.current?.buildings.find((b) => b.landmark === id);
            if (building) {
              setProfileOpen(false);
              visit(building);
            }
          }}
        />
      )}
      {inspection && renderer.current && (
        <BuildingCard
          game={game}
          building={inspection}
          buildings={renderer.current.buildings}
          task={inspection.landmark ? renderer.current.task(inspection.landmark) : undefined}
          select={inspect}
          follow={(id) => {
            inspect(null);
            follow(id);
          }}
          close={() => inspect(null)}
        />
      )}
      <details
        className="map-tools"
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.currentTarget.open = false;
            e.currentTarget.querySelector("summary")?.focus();
          }
        }}
      >
        <summary aria-label="지도 조작" title="지도 회전 및 확대">
          <svg
            aria-hidden="true"
            style={{ transform: `rotate(${flat ? 0 : angle}deg)` }}
            width="100%"
            height="100%"
            viewBox="0 0 40 40"
          >
            <circle cx="20" cy="20" r="16" fill="none" stroke="#c9ac71" strokeDasharray="1 2.14" />
            <path d="M4 20 20 16 36 20 20 24Z M20 36 16 20 24 20Z" fill="#fbe4b0" />
            <path d="M20 3 15 21 20 19 25 21Z" fill="#ff9058" />
            <path d="M20 3V36L25 21Z" fill="#97481e" />
            <circle cx="20" cy="20" r="2.5" fill="#ffdd8b" stroke="#352820" />
          </svg>
        </summary>
        <div className="zoom">
          {!flat && (
            <button
              type="button"
              disabled={!plan.village.homes}
              title="건물 둘러보기"
              aria-label="건물 둘러보기"
              onClick={(e) => {
                const hall = renderer.current?.buildings.find((b) => b.name === "마을 회관");
                if (hall) {
                  const menu = e.currentTarget.closest("details");
                  if (menu) {
                    menu.open = false;
                    menu.querySelector("summary")?.focus();
                  }
                  visit(hall);
                }
              }}
            >
              <Icon name="house" />
            </button>
          )}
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
      </details>
    </div>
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
    <button
      type="button"
      className="notice recap"
      data-expanded={expanded}
      onClick={() => game.open("result")}
    >
      <span className="decision-mark">
        <Butterfly />
      </span>
      <span className="recap-body">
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

function Clock({ game, phase }: { game: GameSession; phase: Phase }) {
  const { world, running, speed, toggle, advance, setSpeed, open, decision } = game;
  const pending = getPendingEvent(world);
  const weather = precipitation(world.weather, game.month);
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
          <span
            className="weather"
            role="img"
            aria-label={weather === "snow" ? "눈" : weather === "rain" ? "비" : "맑음"}
          >
            {weather === "snow" ? (
              <SnowflakeIcon />
            ) : weather === "rain" ? (
              <CloudRainIcon weight="fill" />
            ) : phase === "밤" ? (
              <MoonStarsIcon weight="fill" />
            ) : (
              <SunIcon weight="fill" />
            )}
          </span>
          <div className="calendar">
            <strong>
              {world.tick}
              <small>년</small>
            </strong>
            <b>{game.month + 1}월</b>
          </div>
        </div>
        <button
          type="button"
          className="play"
          aria-label={running ? "일시정지" : "자동 진행"}
          title="진행 / 정지 (Space)"
          onClick={toggle}
        >
          <svg aria-hidden="true" className="year-ring" viewBox="0 0 60 60">
            {months.map((m) => (
              <path
                key={m}
                data-lit={m <= game.month}
                transform={`rotate(${30 * m + 2} 30 30)`}
                d="M30 2 A28 28 0 0 1 42.275 4.834"
              />
            ))}
          </svg>
          {running ? (
            <PauseIcon weight="fill" aria-hidden="true" />
          ) : (
            <PlayIcon weight="fill" aria-hidden="true" />
          )}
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
          {running && <span className="running-label">진행 중</span>}
          <div className="month-step" hidden={running}>
            <button
              type="button"
              onClick={() => advance()}
              aria-label="1개월 진행"
              title="1개월 진행"
              disabled={running}
            >
              <Icon name="step" size={16} />
              <span>1개월</span>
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
              <summary aria-label="추가 진행 옵션" title="추가 진행 옵션">
                <CaretUpIcon aria-hidden="true" />
              </summary>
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
          <button
            type="button"
            onClick={() => advance("next")}
            aria-label="다음 사건"
            title="다음 사건"
          >
            <FastForwardIcon weight="fill" aria-hidden="true" />
            <span>다음 사건</span>
          </button>
        </div>
      </div>
    </section>
  );
}

export function Game() {
  const [phase, onPhase] = useState<Phase>("낮");
  const [store] = useState(() => createSession());
  const game = useStore(store);
  const news = useVillageNews(store);
  const [recent, setRecent] = useState<{
    generation: number;
    resolution: Resolution;
    arrivals: Landmark[];
    flight: View["flight"];
  } | null>(null);
  const feedback = recent?.generation === game.mapGeneration ? recent : null;
  function choose(eventId: string, choiceId: string, art: HTMLImageElement | null) {
    const rect = art?.getBoundingClientRect();
    game.choose(game.world, eventId, choiceId);
    const next = store.getState();
    if (
      !next.running ||
      !next.decision ||
      next.decision === game.decision ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const arrivals = next.world.buildings.filter((id) => !game.world.buildings.includes(id));
    setRecent({
      generation: next.mapGeneration,
      resolution: next.decision.resolution,
      arrivals,
      flight:
        art && rect
          ? {
              src: art.currentSrc || art.src,
              x: rect.left + rect.width / 2,
              y: rect.top + rect.height / 2,
              size: rect.width,
              impact: arrivals.length ? undefined : choiceImpact(next.decision.resolution),
              arrivals,
            }
          : undefined,
    });
  }
  useEffect(() => {
    if (!recent) return;
    const timer = window.setTimeout(() => setRecent(null), 1500);
    return () => window.clearTimeout(timer);
  }, [recent]);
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
        <div className="world-title">
          <span className="standard">
            <Butterfly />
          </span>
          <div>
            <div className="era">
              {CIVILIZATION_AGES.find((a) => a.id === world.age)?.label}
              {game.others.length > 0 && (game.id === 0 ? " · 원본" : ` · 분기 ${game.id}`)}
            </div>
            <h1 aria-label={world.name}>
              <button
                type="button"
                title="세계 이름 변경"
                aria-label="세계 이름 변경"
                onClick={() => open("rename")}
              >
                {world.name}
              </button>
            </h1>
          </div>
        </div>
        <div className="stock">
          {RESOURCES.map(({ id, label }) => {
            const change = feedback?.resolution.changes[id];
            return (
              <div key={id} className={`stock-item ${id}`} title={label}>
                <Image
                  src={`/hud/${id}.webp`}
                  alt={label}
                  width={64}
                  height={64}
                  unoptimized
                  draggable={false}
                />
                {change ? (
                  <span
                    key={feedback?.resolution.eventId}
                    aria-hidden="true"
                    className={`stock-delta ${change > 0 ? "positive" : "negative"}`}
                  >
                    {change > 0 ? "+" : "−"}
                    {Math.abs(change)}
                  </span>
                ) : null}
                <span className="stock-count">
                  <span aria-hidden="true">{label}</span>
                  <strong>{world.resources[id].toLocaleString("ko-KR")}</strong>
                </span>
              </div>
            );
          })}
        </div>
        <div className="tools">
          <button type="button" aria-label="연대기" title="연대기" onClick={() => open("history")}>
            <BookOpenIcon />
            <span>연대기</span>
          </button>
          <button
            type="button"
            aria-label="평행세계"
            title="평행세계"
            onClick={() => open("branches")}
          >
            <GitForkIcon />
            <span>평행세계</span>
          </button>
          <button
            type="button"
            aria-label="저장 및 불러오기"
            title="저장 및 불러오기"
            onClick={() => open("storage")}
          >
            <FloppyDiskIcon />
            <span>저장</span>
          </button>
          <button
            type="button"
            aria-label="게임 메뉴"
            title="게임 메뉴 · 문명 지표 및 결산"
            onClick={() => open("menu")}
          >
            <ListIcon />
            <span>메뉴</span>
          </button>
        </div>
      </header>
      <div className={`seascape ${world.weather}`}>
        <Island
          game={game}
          news={news}
          flight={feedback?.flight}
          arrivals={feedback?.arrivals ?? []}
          phase={phase}
          onPhase={onPhase}
        />
        <Clock game={game} phase={phase} />
      </div>
      {game.panel && <Panel key={game.panel} game={game} news={news.log} choose={choose} />}
    </main>
  );
}
