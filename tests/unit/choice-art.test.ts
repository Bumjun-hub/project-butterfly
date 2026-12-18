import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { EVENTS } from "@/engine/event-catalog";

it("gives every choice including conditional ones its own WebP illustration", () => {
  const pictures = new Set<string>();
  for (const event of EVENTS) {
    for (const choice of event.choices) {
      const path = `public/choices/${event.id}-${choice.id}.webp`;
      const bytes = readFileSync(path);
      expect(bytes.toString("ascii", 8, 12), path).toBe("WEBP");
      const content = bytes.toString("base64");
      expect(pictures.has(content), path).toBe(false);
      pictures.add(content);
    }
  }
});
