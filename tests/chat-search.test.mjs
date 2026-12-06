import test from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";

const out = ".runtime/chat-search.mjs";
await build({ entryPoints: ["src/renderer/ChatSearch.tsx"], bundle: true, platform: "node", format: "esm", external: ["react", "react-dom", "lucide-react"], loader: { ".svg": "text" }, outfile: out, logLevel: "silent" });
const { searchChats, highlight, snippetAround } = await import(`../${out}?${Date.now()}`);

const msg = (id, content, at, role = "user") => ({ id, role, content, at, status: "complete" });
const chats = [
  { id: "c1", projectId: "p", title: "Migracja bazy", agent: "claude", updatedAt: 30, messages: [msg("m1", "Zrób migrację schematu do wersji 19.", 10), msg("m2", "Gotowe: dodałem kolumnę expiresAt.", 20, "assistant")] },
  { id: "c2", projectId: "p", title: "Release notes", agent: "codex", updatedAt: 40, messages: [msg("m3", "Przygotuj notatki do wydania 0.6", 40)] },
];

test("matches messages ignoring case and Polish diacritics, newest first", () => {
  const hits = searchChats(chats, "DODALEM kolumne");
  assert.deepEqual(hits.map((h) => [h.chatId, h.messageId, h.role]), [["c1", "m2", "assistant"]]);
  assert.match(hits[0].snippet, /dodałem kolumnę/);
  assert.deepEqual(searchChats(chats, "wydania").map((h) => h.messageId), ["m3"]);
  assert.deepEqual(searchChats(chats, "migr").map((h) => h.messageId), ["m1"]);
});

test("every word must appear in the same message; title-only matches still open the chat", () => {
  assert.equal(searchChats(chats, "schematu kolumnę").length, 0);
  const title = searchChats(chats, "release");
  assert.deepEqual(title.map((h) => [h.chatId, h.messageId]), [["c2", undefined]]);
  assert.equal(searchChats(chats, "   ").length, 0);
});

test("highlight marks folded matches without changing the text", () => {
  const parts = highlight("Dodałem kolumnę", "dodalem");
  assert.deepEqual(parts, [{ text: "Dodałem", match: true }, { text: " kolumnę", match: false }]);
  assert.equal(highlight("한국어 텍스트", "국").map((p) => p.text).join(""), "한국어 텍스트");
});

test("snippets are one line with ellipses when cut", () => {
  const text = `${"a ".repeat(100)}needle\n\n${"b ".repeat(100)}`;
  const s = snippetAround(text, text.indexOf("needle"), 6, 10);
  assert.ok(s.startsWith("…") && s.endsWith("…") && s.includes("needle") && !s.includes("\n"));
});
