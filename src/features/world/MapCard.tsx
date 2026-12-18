import { useEffect, useRef, type ReactNode } from "react";
import { CIVILIZATION_AGES } from "@/engine/catalog";
import type { Landmark } from "@/rendering/landmarks";
import { Icon } from "./Icon";
import { output } from "./Panel";
import type { GameSession } from "./session";

export function MapCard({
  game,
  titleId,
  closeLabel,
  close,
  children,
}: {
  game: GameSession;
  titleId: string;
  closeLabel: string;
  close: () => void;
  children: ReactNode;
}) {
  const { world } = game;
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = dialog.current;
    node?.showModal();
    return () => node?.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      className="building-card"
      aria-labelledby={titleId}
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
          <button type="button" aria-label={closeLabel} onClick={close}>
            <Icon name="close" />
          </button>
        </div>

        {children}
      </div>
    </dialog>
  );
}
export function WorkFacts({ game, id }: { game: GameSession; id: Landmark }) {
  const work = game.year?.work?.find((w) => w.building === id);
  return (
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
  );
}
