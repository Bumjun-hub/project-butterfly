import { type Consequence, type Impact, WINDOW_YEARS } from "./consequences";
import type { Decision, RecordEntry } from "./history";

export interface CauseNode {
  source: Consequence;
  decision: Decision;
  parentId: string | undefined;
  impact?: Impact;
  followUp?: { tick: number; title: string; outcome?: string };
  children: string[];
  lastYear: number;
}

// Use the retained chronology only. IDs are scoped to this timeline, including after a fork.
export function causeGraph(history: readonly RecordEntry[]) {
  const nodes = new Map<string, CauseNode>();
  const origins = new Map<string, CauseNode>();
  for (const entry of history) {
    if (entry.kind === "event" && entry.causeId) {
      const parent = nodes.get(entry.causeId);
      if (parent) {
        parent.followUp = { tick: entry.tick, title: entry.title };
        origins.set(entry.eventId, parent);
      }
    } else if (entry.kind === "impact") {
      const node = nodes.get(entry.impact.source.id);
      if (node) node.impact = entry.impact;
    } else if (entry.kind === "choice") {
      const { decision } = entry;
      const parent = origins.get(decision.resolution.eventId);
      if (parent?.followUp) parent.followUp.outcome = decision.choice;
      for (const source of decision.resolution.scheduled) {
        nodes.set(source.id, {
          source,
          decision,
          parentId: parent?.source.id,
          children: [],
          lastYear: source.dueTick + WINDOW_YEARS - 1,
        });
        parent?.children.push(source.id);
      }
    } else if (entry.kind === "skip") {
      const parent = origins.get(entry.eventId);
      if (parent?.followUp) parent.followUp.outcome = "개입하지 않음";
    }
  }
  return nodes;
}

export function causePath(graph: ReadonlyMap<string, CauseNode>, id: string) {
  const steps: CauseNode[] = [];
  let node = graph.get(id);
  while (node && steps.length < graph.size) {
    steps.push(node);
    node = node.parentId ? graph.get(node.parentId) : undefined;
  }
  return steps.reverse();
}
