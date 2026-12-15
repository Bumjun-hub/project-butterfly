import { type AnnualBalance, COMMAND_VERSION, createWorld, executeCommand } from "../src/engine";

function simulate(args: string[]) {
  const report = args[0] === "--report";
  const inputs = report ? args.slice(1) : args;
  const [seed, ...batches] = inputs;
  if (!seed || batches.length === 0 || inputs.some((arg) => !/^\d+$/.test(arg))) {
    throw new Error(
      "사용법은 npm run simulate -- [--report] <시드> <틱 수> [추가 틱 수 ...] 입니다.",
    );
  }

  let world = createWorld(Number(seed));
  let lastYear: AnnualBalance | null = null;
  for (const ticks of batches) {
    const result = executeCommand(world, {
      version: COMMAND_VERSION,
      expectedRevision: world.revision,
      type: "ADVANCE",
      ticks: Number(ticks),
    });
    if (!result.ok) throw new Error(result.error);
    world = result.world;
    lastYear = result.lastYear;
  }
  return report ? { world, lastYear } : world;
}

try {
  console.log(JSON.stringify(simulate(process.argv.slice(2)), null, 2));
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
