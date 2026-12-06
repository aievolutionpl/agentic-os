import test from "node:test";
import assert from "node:assert/strict";
import { mergeModels, suggestedModels } from "../dist/model-catalog.js";

test("curated Claude catalog lists current families with aliases and pinned IDs", () => {
  const ids = suggestedModels("claude").map((m) => m.id);
  for (const id of ["opus", "sonnet", "haiku", "claude-fable-5-2", "claude-opus-5-5", "claude-sonnet-5-5", "claude-haiku-5-5"]) assert.ok(ids.includes(id), id);
  assert.ok(suggestedModels("claude").every((m) => m.suggested === true));
  assert.match(suggestedModels("claude", "en")[0].name, /latest/);
  assert.deepEqual(suggestedModels("antigravity"), []);
});

test("live models win, duplicates and blanks are dropped, suggestions fill the rest", () => {
  const merged = mergeModels(
    [{ id: "opus", name: "Opus (live)" }, { id: "opus", name: "dup" }, { id: " ", name: "blank" }, { id: "x/y", name: "" }],
    suggestedModels("claude"),
  );
  assert.equal(merged[0].name, "Opus (live)");
  assert.equal(merged[0].suggested, undefined);
  assert.equal(merged[1].name, "x/y");
  assert.equal(merged.filter((m) => m.id === "opus").length, 1);
  assert.ok(merged.some((m) => m.id === "claude-opus-5-5" && m.suggested));
});
