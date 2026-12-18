import { createStore } from "zustand/vanilla";
import {
  beginning,
  record,
  root,
  checkout,
  fork,
  restoreBranch,
  type Multiverse,
  decodeSave,
  type RecordEntry,
  type WorldState,
  getPendingEvent,
} from "@/engine";

export const SPEEDS = [1, 2, 5] as const;
type Speed = (typeof SPEEDS)[number];
type Panel =
  | "menu"
  | "news"
  | "create"
  | "rename"
  | "guide"
  | "ledger"
  | "civilization"
  | "event"
  | "result"
  | "stats"
  | "history"
  | "branches"
  | "storage";
export type GameSession = Multiverse & {
  month: number;
  mapGeneration: number;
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
  tick: (expected: WorldState, month: number) => void;
  advance: (mode?: "month" | "year" | "next" | "skip") => void;
  choose: (expected: WorldState, eventId: string, choiceId: string) => void;
  configure: (name: string, seed?: string) => void;
  restore: (eventId: string) => void;
  fork: (eventId: string) => void;
  checkout: (id: number) => void;
  load: (text: string) => string | null;
};

// One store per mounted game. Only engine commands change an existing world.
export function createSession() {
  return createStore<GameSession>()((set, get) => {
    function replace(timeline: Multiverse) {
      set({
        ...timeline,
        month: timeline.month ?? 0,
        mapGeneration: get().mapGeneration + 1,
        running: false,
        error: null,
        panel: timeline.world.pendingEvent ? "event" : null,
      });
    }
    function progress(mode: "month" | "year" | "next" | "skip" | "timer" = "month") {
      const state = get();
      const automatic = mode === "timer";
      if (mode === "skip" && (state.panel !== "event" || !state.world.pendingEvent)) return;
      if (automatic && (!state.running || state.panel)) return;
      if (!automatic && state.panel && mode !== "skip") return;
      if (!automatic && mode !== "skip" && state.world.pendingEvent) return state.open("event");
      // In December the annual transition already expires an unanswered offer.
      if (mode !== "year" && mode !== "next" && state.month < 11) {
        if (mode === "skip") {
          const offer = getPendingEvent(state.world);
          if (!offer) return;
          const result = record(state, { type: "SKIP_EVENT", eventId: offer.eventId });
          if (!result) return set({ error: "이 사건을 넘길 수 없어요." });
          set({
            world: result.world,
            history: [...state.history, ...result.entries],
            month: state.month + 1,
            panel: null,
            error: null,
          });
        } else set({ month: state.month + 1, error: null });
        return;
      }
      let world = state.world;
      let year = state.year;
      const entries: RecordEntry[] = [];
      // Bound the search even if a world can no longer produce events.
      for (let i = 0; i < (mode === "next" ? 100 : 1); i++) {
        const result = record({ world, year, decision: state.decision }, { type: "ADVANCE" });
        if (!result) return set({ running: false, error: "더 이상 시간을 진행할 수 없어요." });
        world = result.world;
        year = result.year;
        entries.push(...result.entries);
        if (world.pendingEvent) break;
      }
      const stop = !!world.pendingEvent && (!automatic || state.stopOnEvent);
      set({
        world,
        year,
        history: entries.length ? [...state.history, ...entries] : state.history,
        month: mode === "year" ? state.month : 0,
        running: automatic && !stop,
        panel: stop ? "event" : null,
        error:
          mode === "next" && !world.pendingEvent ? "100년 동안 사건이 없어 잠시 멈췄어요." : null,
      });
    }
    return {
      ...root(beginning(12345)),
      month: 0,
      mapGeneration: 0,
      fork: (eventId) => {
        const next = fork(get(), eventId);
        if (!next) return set({ error: "분기할 사건을 찾을 수 없어요." });
        replace(next);
      },
      checkout: (id) => {
        const next = checkout(get(), id);
        if (!next) return set({ error: "전환할 세계를 찾을 수 없어요." });
        replace(next);
      },
      restore: (eventId) => {
        const restored = restoreBranch(get(), eventId);
        if (!restored) return set({ error: "이 사건은 복원할 수 없어요." });
        replace({ ...get(), ...restored, month: 0 });
      },
      load: (text) => {
        const parsed = decodeSave(text);
        if (!parsed.ok) return parsed.error;
        replace("others" in parsed.timeline ? parsed.timeline : root(parsed.timeline));
        return null;
      },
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
      tick: (expected, month) => {
        if (expected === get().world && month === get().month) progress("timer");
      },
      advance: progress,
      choose: (expected, eventId, choiceId) => {
        const { world, panel } = get();
        if (panel !== "event" || world !== expected) return;
        const result = record(get(), { type: "CHOOSE", eventId, choiceId });
        if (!result) return set({ error: "현재 사건에서 선택할 수 없어요." });
        set({
          world: result.world,
          decision: result.decision,
          history: [...get().history, ...result.entries],
          panel: null,
          running: true,
          error: null,
        });
      },
      configure: (name, seed) => {
        if (seed !== undefined && (!/^\d+$/.test(seed) || Number(seed) > 0xffff_ffff))
          return set({ error: "시드는 0부터 4,294,967,295까지의 정수로 입력해 주세요." });
        const current = seed === undefined ? get() : beginning(Number(seed));
        let { world, history } = current;
        if (name.trim() !== world.name) {
          const result = record(current, { type: "RENAME_WORLD", name });
          if (!result) return set({ error: "세계 이름을 1~40자로 입력해 주세요." });
          world = result.world;
          history = [...history, ...result.entries];
        }
        set({
          world,
          history,
          panel: null,
          running: false,
          error: null,
          ...(seed === undefined
            ? {}
            : {
                year: null,
                month: 0,
                decision: null,
                id: 0,
                forkPoint: null,
                others: [],
                mapGeneration: get().mapGeneration + 1,
              }),
        });
      },
    };
  });
}
