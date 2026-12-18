import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { CIVILIZATION_AGES } from "@/engine/catalog";
import { landmarks, type Landmark } from "@/rendering/landmarks";
import { Butterfly, Icon } from "./Icon";
import type { createSession, GameSession } from "./session";

const limit = 20;
const titles = { jobs: "새 직업", building: "건물 완공", age: "시대 발전" };
export type NewsItem = {
  id: number;
  year: number;
  month: number;
  kind: keyof typeof titles;
  title: string;
  detail: string;
  portrait?: Landmark;
};
export function useVillageNews(store: ReturnType<typeof createSession>) {
  const [log, setLog] = useState<NewsItem[]>([]);
  const [queue, setQueue] = useState<NewsItem[]>([]);
  const pending = useRef(new Set<Landmark>());
  const serial = useRef(0);
  const publish = useCallback((data: Omit<NewsItem, "id">) => {
    const item = { ...data, id: ++serial.current };
    setLog((items) => [item, ...items].slice(0, limit));
    setQueue((items) => [...items, item].slice(-limit));
  }, []);
  const dismiss = useCallback(() => setQueue((items) => items.slice(1)), []);
  useEffect(
    () =>
      store.subscribe((next, prev) => {
        if (next.mapGeneration !== prev.mapGeneration) {
          pending.current.clear();
          setLog([]);
          setQueue([]);
          return;
        }
        if (next.panel === "news" && prev.panel !== "news") setQueue([]);
        if (next.history === prev.history) return;
        for (const entry of next.history.slice(prev.history.length)) {
          if (entry.kind === "age") {
            const age = CIVILIZATION_AGES.find((a) => a.id === entry.to);
            if (age)
              publish({
                year: entry.tick,
                month: 0,
                kind: "age",
                title: age.label,
                detail: `인구 ${entry.population}명 · 기술 ${entry.technology}`,
              });
          }
        }
        const added = next.world.buildings.filter((id) => !prev.world.buildings.includes(id));
        const first = added[0];
        if (!first) return;
        for (const id of added) pending.current.add(id);
        publish({
          year: next.world.tick,
          month: next.month,
          kind: "jobs",
          portrait: first,
          title: added.map((id) => landmarks[id].role).join(" · "),
          detail: added.map((id) => landmarks[id].name).join(" · "),
        });
      }),
    [store, publish],
  );

  // Only new workplaces from this timeline can report completion, even after a renderer reset.
  const ready = useCallback(
    (generation: number, finished: readonly Landmark[]) => {
      const current = store.getState();
      if (generation !== current.mapGeneration) return;
      const completed = finished.filter((id) => pending.current.delete(id));
      if (!completed.length) return;
      publish({
        year: current.world.tick,
        month: current.month,
        kind: "building",
        title: completed.map((id) => landmarks[id].name).join(" · "),
        detail: `담당 주민 · ${completed.map((id) => landmarks[id].role).join(" · ")}`,
      });
    },
    [store, publish],
  );
  return { log, current: queue[0], dismiss, ready };
}

function Badge({ item }: { item: NewsItem }) {
  return (
    <span className="news-badge" aria-hidden="true">
      {item.portrait ? (
        <Image alt="" width={36} height={36} src={`/hud/job-${item.portrait}.webp`} unoptimized />
      ) : item.kind === "age" ? (
        <Butterfly />
      ) : (
        <Icon name="house" size={22} />
      )}
    </span>
  );
}

export function NewsToast({
  item,
  dismiss,
  open,
}: {
  item: NewsItem | undefined;
  dismiss: () => void;
  open: GameSession["open"];
}) {
  useEffect(() => {
    if (!item) return;
    const timer = window.setTimeout(dismiss, 3600);
    return () => window.clearTimeout(timer);
  }, [item, dismiss]);
  return (
    <div className="news-region" aria-live="polite" aria-atomic="true">
      {item && (
        <div className="news-toast" key={item.id}>
          <button
            type="button"
            className="read-news"
            onClick={() => open("news")}
            title="마을 소식 모두 보기"
          >
            <Badge item={item} />
            <span>
              <small>{titles[item.kind]}</small>
              <strong>{item.title}</strong>
            </span>
          </button>
          <button type="button" className="skip-news" onClick={dismiss} aria-label="알림 닫기">
            <Icon name="close" size={15} />
          </button>
        </div>
      )}
    </div>
  );
}
export function NewsLog({ items }: { items: readonly NewsItem[] }) {
  return (
    <>
      <p>
        이번 플레이에서 받은 소식을 최근 {limit}건까지 보여 줘요. 세계를 바꾸거나 불러오면 목록이
        비워져요.
      </p>
      {items.length ? (
        <ol className="news-log">
          {items.map((item) => (
            <li key={item.id}>
              <Badge item={item} />
              <div>
                <small>
                  {item.year}년 {item.month + 1}월 · {titles[item.kind]}
                </small>
                <strong>{item.title}</strong>
                <span>{item.detail}</span>
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p>새 직업이 생기거나 건물이 완공되고 시대가 바뀌면 여기에 기록돼요.</p>
      )}
    </>
  );
}
