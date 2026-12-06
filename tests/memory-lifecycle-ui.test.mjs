import test from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";

const out = ".runtime/memory-lifecycle-ui.mjs";
await build({ entryPoints: ["src/renderer/memory-lifecycle.tsx"], bundle: true, platform: "node", format: "esm", external: ["react", "react-dom", "lucide-react"], loader: { ".svg": "text" }, outfile: out, logLevel: "silent" });
const { memoryState, filterMemory, expiryFor } = await import(`../${out}?${Date.now()}`);

const now = Date.parse("2026-12-06T12:00:00Z");
const day = 86_400_000;
const at = (offset) => new Date(now + offset).toISOString();

test("memory state mirrors the store: replaced and expired notes leave context, near expiry is flagged", () => {
  assert.equal(memoryState({}, now), "live");
  assert.equal(memoryState({ expiresAt: at(30 * day) }, now), "live");
  assert.equal(memoryState({ expiresAt: at(2 * day) }, now), "expiring");
  assert.equal(memoryState({ expiresAt: at(-1) }, now), "expired");
  assert.equal(memoryState({ expiresAt: at(30 * day), supersededBy: "m2" }, now), "superseded");
  assert.equal(memoryState({ expiresAt: "not a date" }, now), "live");
});

test("current/out-of-date filter splits notes without losing any", () => {
  const rows = [{ id: "a" }, { id: "b", expiresAt: at(-day) }, { id: "c", supersededBy: "a" }, { id: "d", expiresAt: at(day) }];
  const ids = (filter) => filterMemory(rows, filter, now).map((r) => r.id);
  assert.deepEqual(ids("current"), ["a", "d"]);
  assert.deepEqual(ids("stale"), ["b", "c"]);
  assert.deepEqual(ids("all"), ["a", "b", "c", "d"]);
});

test("expiry choices produce future ISO times the store accepts, never for invalid input", () => {
  assert.equal(expiryFor("never", "", now), null);
  assert.equal(expiryFor("7", "", now), at(7 * day));
  assert.equal(expiryFor("custom", "", now), null);
  assert.equal(expiryFor("custom", "2027-13", now), null);
  const custom = new Date(expiryFor("custom", "2027-01-15", now));
  assert.equal(custom.getFullYear(), 2027);
  assert.equal(custom.getMonth(), 0);
  assert.equal(custom.getDate(), 15);
  assert.equal(custom.getHours(), 23);
});
