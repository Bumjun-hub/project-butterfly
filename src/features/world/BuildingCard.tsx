import Image from "next/image";
import { useEffect, useRef } from "react";
import { CIVILIZATION_AGES } from "@/engine/catalog";
import { builtLandmarks, landmarks, type Landmark } from "@/rendering/landmarks";
import type { Building } from "@/rendering/village";
import { Icon } from "./Icon";
import { output } from "./Panel";
import type { GameSession } from "./session";

export function BuildingCard({
  game,
  building,
  buildings,
  task,
  select,
  follow,
  close,
}: {
  game: GameSession;
  building: Building;
  buildings: readonly Building[];
  task: string | undefined;
  select: (b: Building) => void;
  follow: (id: Landmark) => void;
  close: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = dialog.current;
    node?.showModal();
    return () => node?.close();
  }, []);
  const { world, year } = game;
  const id = building.landmark;
  const first = id ? builtLandmarks(game.history).get(id) : null;
  const work = year?.work?.find((w) => w.building === id);
  const descriptions: Record<string, string> = {
    "마을 회관": "회관의 지붕과 탑은 마을의 시대와 특성에 따라 달라져요.",
    "광장 우물": "마을 길이 만나는 곳이에요. 주민들이 광장을 오가는 모습을 관찰해 보세요.",
    경작지: "계절이 바뀌면 작물도 자라요. 농부를 따라가 밭일을 살펴보세요.",
    풍차: "농경 시대부터 밭 옆에 세워져요. 마을을 관찰하면 날개가 돌아요.",
    "강변 망루": "강 건너 마을의 서쪽 길을 지켜보는 망루예요.",
    "북쪽 탑": "마을의 기술이 발달하면서 세워진 탑이에요.",
  };
  return (
    <dialog
      ref={dialog}
      className="building-card"
      aria-labelledby="building-name"
      onCancel={close}
      onPointerUp={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="building-inner">
        <div className="panel-head">
          <span className="age">
            <i />
            {CIVILIZATION_AGES.find((a) => a.id === world.age)?.label} · {world.tick}년{" "}
            {game.month + 1}월
          </span>
          <button type="button" aria-label="건물 정보 닫기" onClick={close}>
            <Icon name="close" />
          </button>
        </div>
        <h2 id="building-name">{building.name}</h2>
        {id ? (
          <>
            <div className="building-worker">
              <Image src={`/hud/job-${id}.webp`} width={60} height={60} unoptimized alt="" />
              <div>
                <strong>{landmarks[id].role}</strong>
                <span>{task}</span>
              </div>
            </div>
            <dl className="ledger building-facts">
              <div>
                <dt>맑은 해 효과</dt>
                <dd>{output(id)}</dd>
              </div>
              <div>
                <dt>최근 결산</dt>
                <dd>
                  {!work
                    ? "집계 전"
                    : work.status === "rain"
                      ? "강수로 휴업"
                      : work.status === "vacant"
                        ? "일손 부족"
                        : output(id, work.amount)}
                </dd>
              </div>
            </dl>
            {first && (
              <div className="building-origin">
                <strong>{first.year}년 · 건설 계기</strong>
                <p>{first.choice}</p>
              </div>
            )}
            <button className="visit" type="button" onClick={() => follow(id)}>
              {landmarks[id].role} 따라가기 <Icon name="arrow" size={16} />
            </button>
          </>
        ) : (
          <>
            <p>
              {building.floors
                ? `${building.floors}층 주택이에요. 인구와 기술, 시대에 따라 주택 수와 층수가 달라져요.`
                : descriptions[building.name]}
            </p>
            <dl className="ledger building-facts">
              <div>
                <dt>마을 인구</dt>
                <dd>{world.resources.population.toLocaleString("ko-KR")}명</dd>
              </div>
              <div>
                <dt>마을 주택</dt>
                <dd>{buildings.filter((b) => b.floors && !b.landmark).length}채</dd>
              </div>
              {building.name === "경작지" && year && (
                <div>
                  <dt>최근 연간 수확</dt>
                  <dd>{year.harvest}</dd>
                </div>
              )}
            </dl>
          </>
        )}
        <select
          aria-label="건물 둘러보기"
          value={building.name}
          onChange={(e) => {
            const next = buildings.find((b) => b.name === e.target.value);
            if (next) select(next);
          }}
        >
          {buildings.map((b) => (
            <option key={b.name}>{b.name}</option>
          ))}
        </select>
      </div>
    </dialog>
  );
}
