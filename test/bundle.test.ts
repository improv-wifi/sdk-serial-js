// Runs the real build (tsc + the real rollup config) and asserts on the
// emitted chunks. Two invariants guard the web bundle:
//
// 1. The entry (serial-launch-button.js) is a public contract: users drop it
//    into a <script> tag, so it must be a single self-contained file with no
//    static imports of other chunks. Lazy chunks load via dynamic import().
// 2. No lazy chunk may import the entry. CDNs rewrite chunk imports to a
//    pinned version URL while pages load the entry from a version-range URL,
//    so the entry would be evaluated twice and its customElements.define
//    would throw.
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { rollup, type OutputChunk } from "rollup";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import config from "../rollup.config.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ENTRY = "serial-launch-button.js";

let scratch: string;
let chunks: OutputChunk[];

beforeAll(async () => {
  // Inside the repo so node resolution of lit / @material/web works.
  const cache = path.join(root, "node_modules", ".cache");
  mkdirSync(cache, { recursive: true });
  scratch = mkdtempSync(path.join(cache, "bundle-test-"));

  execFileSync(
    path.join(root, "node_modules", ".bin", "tsc"),
    ["--outDir", scratch, "--declaration", "false"],
    { cwd: root, stdio: "pipe" },
  );

  const bundle = await rollup({
    ...config,
    input: path.join(scratch, ENTRY),
  });
  const { output } = await bundle.generate(config.output);
  await bundle.close();
  chunks = output.filter((o): o is OutputChunk => o.type === "chunk");
}, 120_000);

afterAll(() => {
  if (scratch) {
    rmSync(scratch, { recursive: true, force: true });
  }
});

describe("web bundle", () => {
  it("has exactly one entry chunk named serial-launch-button.js", () => {
    const entries = chunks.filter((c) => c.isEntry);
    expect(entries).toHaveLength(1);
    expect(entries[0].fileName).toBe(ENTRY);
  });

  it("keeps the entry self-contained with no static imports", () => {
    const entry = chunks.find((c) => c.isEntry)!;
    expect(entry.imports).toEqual([]);
  });

  it("still loads the dialog lazily", () => {
    const entry = chunks.find((c) => c.isEntry)!;
    expect(entry.dynamicImports.length).toBeGreaterThan(0);
  });

  it("never lets a lazy chunk import the entry", () => {
    const lazy = chunks.filter((c) => !c.isEntry);
    expect(lazy.length).toBeGreaterThan(0);
    for (const chunk of lazy) {
      expect(chunk.imports).not.toContain(ENTRY);
      expect(chunk.dynamicImports).not.toContain(ENTRY);
    }
  });
});
