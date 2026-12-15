import { createStore } from "zustand/vanilla";
import {
  type AnnualBalance,
  COMMAND_VERSION,
  createWorld,
  executeCommand,
  getPendingEvent,
  type Resolution,
  type WorldState,
} from "@/engine";

export const SPEEDS = [1, 2, 5] as const;
type Speed = (typeof SPEEDS)[number];
type Panel =
  "create" | "rename" | "guide" | "ledger" | "civilization" | "event" | "result" | "stats";
type Decision = { title: string; choice: string; year: number; resolution: Resolution };
export type GameSession = {
  world: WorldState;
  year: AnnualBalance | null;
  decision: Decision | null;
  panel: Panel | null;
  speed: Speed;
  running: boolean;
  stopOnEvent: boolean;
  error: string | null;
  open: (panel: Panel | null) => void;
  toggle: () => void;
  pause: () => void;
  setSpeed: (speed: Speed) => void;
  setStop: (stop: boolean) => void;
  tick: (expected: WorldState) => void;
  advance: (mode: "year" | "next" | "skip") => void;
  choose: (expected: WorldState, eventId: string, choiceId: string) => void;
  configure: (name: string, seed?: string) => void;
};

function command(world: WorldState) {
  return { version: COMMAND_VERSION, expectedRevision: world.revision } as const;
}

// One store per mounted game. Only engine commands change an existing world.
export function createSession() {
  return createStore<GameSession>()((set, get) => {
    function progress(mode: "year" | "next" | "skip" | "timer") {
      const state = get();
      const automatic = mode === "timer";
      if (mode === "skip" && state.panel !== "event") return;
      if (automatic && (!state.running || state.panel)) return;
      if (!automatic && state.panel && mode !== "skip") return;
      if (!automatic && mode !== "skip" && state.world.pendingEvent) return state.open("event");
      let world = state.world;
      let year = state.year;
      // Bound the search even if a world can no longer produce events.
      for (let i = 0; i < (mode === "next" ? 100 : 1); i++) {
        const result = executeCommand(world, { ...command(world), type: "ADVANCE", ticks: 1 });
        if (!result.ok) return set({ running: false, error: "더 이상 시간을 진행할 수 없어요." });
        world = result.world;
        year = result.lastYear;
        if (world.pendingEvent) break;
      }
      const stop = !!world.pendingEvent && (!automatic || state.stopOnEvent);
      set({
        world,
        year,
        running: automatic && !stop,
        panel: stop ? "event" : null,
        error:
          mode === "next" && !world.pendingEvent ? "100년 동안 사건이 없어 잠시 멈췄어요." : null,
      });
    }
    return {
      world: createWorld(12345),
      year: null,
      decision: null,
      panel: null,
      running: false,
      speed: 1,
      stopOnEvent: true,
      error: null,
      open: (panel) => set({ panel, running: false, error: null }),
      pause: () => set({ running: false }),
      toggle: () => {
        const state = get();
        if (state.panel) return;
        if (!state.running && state.stopOnEvent && state.world.pendingEvent)
          return state.open("event");
        set({ running: !state.running, error: null });
      },
      setSpeed: (speed) => set({ speed }),
      setStop: (stopOnEvent) => set({ stopOnEvent }),
      tick: (expected) => {
        if (expected === get().world) progress("timer");
      },
      advance: progress,
      choose: (expected, eventId, choiceId) => {
        const { world, panel } = get();
        if (panel !== "event" || world !== expected) return;
        const event = getPendingEvent(world);
        const choice = event?.choices.find((item) => item.id === choiceId);
        const result = executeCommand(world, {
          ...command(world),
          type: "CHOOSE",
          eventId,
          choiceId,
        });
        if (!result.ok || !result.resolution || !event || !choice)
          return set({ error: "현재 사건에서 선택할 수 없어요." });
        set({
          world: result.world,
          decision: {
            title: event.title,
            choice: choice.title,
            year: world.tick,
            resolution: result.resolution,
          },
          panel: "result",
          running: false,
          error: null,
        });
      },
      configure: (name, seed) => {
        if (seed !== undefined && (!/^\d+$/.test(seed) || Number(seed) > 0xffff_ffff))
          return set({ error: "시드는 0부터 4,294,967,295까지의 정수로 입력해 주세요." });
        let world = seed === undefined ? get().world : createWorld(Number(seed));
        if (name.trim() !== world.name) {
          const result = executeCommand(world, { ...command(world), type: "RENAME_WORLD", name });
          if (!result.ok) return set({ error: "세계 이름을 1~40자로 입력해 주세요." });
          world = result.world;
        }
        set({
          world,
          panel: null,
          running: false,
          error: null,
          ...(seed === undefined ? {} : { year: null, decision: null }),
        });
      },
    };
  });
}
