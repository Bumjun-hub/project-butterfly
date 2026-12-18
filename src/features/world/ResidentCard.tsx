import Image from "next/image";
import { landmarks, type Landmark } from "@/rendering/landmarks";
import { occupations } from "@/rendering/landscape";
import { MapCard, WorkFacts } from "./MapCard";
import { Icon } from "./Icon";
import type { GameSession } from "./session";

// Keep names independent of unlock order, branch history and the simulation RNG.
const names = [
  "다온",
  "여울",
  "한결",
  "이슬",
  "도윤",
  "가람",
  "하늘",
  "마루",
  "서리",
  "은솔",
  "나래",
  "해솔",
  "별하",
];
const roles = [...occupations.map(({ id }) => id), ...Object.keys(landmarks)];
const routes: Record<string, string> = {
  farmer: "광장 ↔ 경작지",
  fisher: "마을 ↔ 부두",
  porter: "강 건너 ↔ 광장",
  water: "광장 우물 ↔ 부두",
};

export function residentProfile(seed: number, id: number | Landmark) {
  const job =
    typeof id === "string"
      ? { name: landmarks[id].role, portrait: `job-${id}` }
      : occupations.find((o) => o.id === id);
  if (!job) return null;
  return {
    id,
    role: job.name,
    portrait: job.portrait,
    name: names[(seed + roles.indexOf(id)) % names.length],
  };
}

export function ResidentCard({
  game,
  resident,
  task,
  close,
  visit,
}: {
  game: GameSession;
  resident: NonNullable<ReturnType<typeof residentProfile>>;
  task: string;
  close: () => void;
  visit: (id: Landmark) => void;
}) {
  const { id, name, role, portrait } = resident;
  const { year } = game;
  return (
    <MapCard game={game} titleId="resident-name" closeLabel="주민 정보 닫기" close={close}>
      <div className="resident-identity">
        <Image src={`/hud/${portrait}.webp`} alt="" width={86} height={86} unoptimized />
        <div>
          <h2 id="resident-name">
            {name} <small>{role}</small>
          </h2>
          <p>{task}</p>
        </div>
      </div>
      {typeof id === "string" ? (
        <>
          <h3 className="duty-heading">
            <Icon name="house" size={17} />
            {landmarks[id].name}
          </h3>
          <WorkFacts id={id} game={game} />
          <button type="button" className="visit" onClick={() => visit(id)}>
            일터 살펴보기 <Icon name="arrow" size={16} />
          </button>
        </>
      ) : (
        <>
          <h3 className="duty-heading">
            <Icon name="territory" size={17} />
            {routes[portrait]}
          </h3>
          <div className="village-yield">
            <strong>마을 전체 · 최근 결산</strong>
            {year ? (
              <dl className="ledger building-facts">
                <div>
                  <dt>식량 수확</dt>
                  <dd>{year.harvest.toLocaleString("ko-KR")}</dd>
                </div>
                <div>
                  <dt>식량 소비</dt>
                  <dd>{year.consumed.toLocaleString("ko-KR")}</dd>
                </div>
              </dl>
            ) : (
              <p>첫해가 끝나면 수확량과 소비량이 기록돼요.</p>
            )}
          </div>
          <button type="button" className="visit" onClick={close}>
            관찰로 돌아가기 <Icon name="arrow" size={16} />
          </button>
        </>
      )}
    </MapCard>
  );
}
