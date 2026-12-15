import {
  type AnnualBalance,
  COMMAND_VERSION,
  createWorld,
  describeCivilization,
  executeCommand,
  getPendingEvent,
  MAX_TICKS_PER_COMMAND,
  type Resolution,
  type Impact,
  type WorldCommand,
} from "../src/engine";

function simulate(args: string[]) {
  const report = args[0] === "--report";
  const inputs = report ? args.slice(1) : args;
  const [seed, ...batches] = inputs;
  if (!seed || !/^\d+$/.test(seed) || batches.length === 0) {
    throw new Error(
      "사용법은 npm.cmd run simulate -- [--report] <시드> <틱 수 | next> [사건ID=선택ID | 틱 수 | next ...] 입니다.",
    );
  }

  let world = createWorld(Number(seed));
  let lastYear: AnnualBalance | null = null;
  const resolutions: Resolution[] = [];
  const impacts: Impact[] = [];
  function run(command: WorldCommand) {
    const result = executeCommand(world, command);
    if (!result.ok) throw new Error(result.error);
    world = result.world;
    if (result.lastYear) lastYear = result.lastYear;
    if (result.resolution) resolutions.push(result.resolution);
    if (result.impacts) impacts.push(...result.impacts);
  }
  const base = () => ({ version: COMMAND_VERSION, expectedRevision: world.revision }) as const;
  for (const input of batches) {
    if (input === "next") {
      for (let year = 0; year < MAX_TICKS_PER_COMMAND; year++) {
        run({ ...base(), type: "ADVANCE", ticks: 1 });
        if (world.pendingEvent) break;
      }
      if (!world.pendingEvent) throw new Error("10,000년 안에 발생한 사건이 없습니다.");
    } else if (/^\d+$/.test(input)) {
      run({ ...base(), type: "ADVANCE", ticks: Number(input) });
    } else {
      const [eventId, choiceId, ...extra] = input.split("=");
      if (!eventId || !choiceId || extra.length)
        throw new Error("틱 수, next 또는 사건ID=선택ID를 입력하세요.");
      run({ ...base(), type: "CHOOSE", eventId, choiceId });
    }
  }
  return report
    ? {
        world,
        lastYear,
        civilization: describeCivilization(world),
        pending: getPendingEvent(world),
        resolutions,
        impacts,
      }
    : world;
}

try {
  console.log(JSON.stringify(simulate(process.argv.slice(2)), null, 2));
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
