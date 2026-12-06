import React, { useEffect, useMemo, useRef, useState } from "react";
import type { ChatSession } from "../shared";
import { Icon, Modal, agentName } from "./ui";

export interface ChatHit {
  chatId: string;
  projectId: string;
  title: string;
  agent: ChatSession["agent"];
  /** Matching message; absent when only the title matched. */
  messageId?: string;
  role?: "user" | "assistant";
  snippet: string;
  at: number;
}

const fold = (text: string) =>
  text.normalize("NFD").replace(/\p{Diacritic}/gu, "").replace(/ł/g, "l").replace(/Ł/g, "L").toLocaleLowerCase();

/** Short excerpt around the first match, collapsed to one line. */
export function snippetAround(text: string, start: number, length: number, radius = 60) {
  const from = Math.max(0, start - radius),
    to = Math.min(text.length, start + length + radius);
  const body = text.slice(from, to).replace(/\s+/g, " ").trim();
  return `${from > 0 ? "…" : ""}${body}${to < text.length ? "…" : ""}`;
}

/**
 * Finds the query in chat titles and messages, ignoring case and Polish
 * diacritics. Every word must appear in the same message (or the title).
 * Newest messages first; at most `limit` hits and three per chat.
 */
export function searchChats(chats: readonly ChatSession[], query: string, limit = 50): ChatHit[] {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const hits: ChatHit[] = [];
  for (const chat of chats) {
    const base = { chatId: chat.id, projectId: chat.projectId, title: chat.title, agent: chat.agent };
    const found: ChatHit[] = [];
    for (let i = chat.messages.length - 1; i >= 0 && found.length < 3; i--) {
      const message = chat.messages[i]!;
      const folded = fold(message.content);
      if (!words.every((word) => folded.includes(word))) continue;
      // fold() keeps the length of Latin text (one base letter per character), so the
      // folded index points into the original content; otherwise start at the top.
      const at = folded.length === message.content.length ? folded.indexOf(words[0]!) : 0;
      found.push({ ...base, messageId: message.id, role: message.role, snippet: snippetAround(message.content, at, words[0]!.length), at: message.at });
    }
    if (!found.length && words.every((word) => fold(chat.title).includes(word)))
      found.push({ ...base, snippet: chat.messages[0]?.content.replace(/\s+/g, " ").slice(0, 120) ?? "", at: chat.updatedAt });
    hits.push(...found);
  }
  return hits.sort((a, b) => b.at - a.at).slice(0, limit);
}

/** Splits text into plain and highlighted parts for every query word. */
export function highlight(text: string, query: string): { text: string; match: boolean }[] {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (!words.length) return [{ text, match: false }];
  const folded = fold(text);
  // Scripts whose letters decompose into several code points shift indexes: skip marks.
  if (folded.length !== text.length) return [{ text, match: false }];
  const marks = new Array<boolean>(text.length).fill(false);
  for (const word of words)
    for (let at = folded.indexOf(word); at >= 0; at = folded.indexOf(word, at + word.length))
      marks.fill(true, at, at + word.length);
  const parts: { text: string; match: boolean }[] = [];
  for (let i = 0; i < text.length; i++) {
    const last = parts[parts.length - 1];
    if (last && last.match === marks[i]) last.text += text[i];
    else parts.push({ text: text[i]!, match: marks[i]! });
  }
  return parts;
}

export function ChatSearch({ open, onClose, onOpen, language }: {
  open: boolean;
  onClose: () => void;
  onOpen: (hit: ChatHit) => void;
  language: "pl" | "en";
}) {
  const pl = language === "pl";
  const [chats, setChats] = useState<ChatSession[] | null>(null),
    [failed, setFailed] = useState(false),
    [query, setQuery] = useState(""),
    [index, setIndex] = useState(0);
  const input = useRef<HTMLInputElement>(null),
    list = useRef<HTMLUListElement>(null);
  useEffect(() => {
    if (!open) return;
    let alive = true;
    setQuery("");
    setIndex(0);
    setFailed(false);
    queueMicrotask(() => input.current?.focus());
    window.agenting?.chatList?.()
      .then((rows) => alive && setChats(rows))
      .catch(() => alive && setFailed(true));
    return () => { alive = false; };
  }, [open]);
  const hits = useMemo(() => searchChats(chats ?? [], query), [chats, query]);
  useEffect(() => setIndex(0), [query]);
  useEffect(() => {
    list.current?.querySelector<HTMLElement>(`[data-index="${index}"]`)?.scrollIntoView({ block: "nearest" });
  }, [index]);
  const choose = (hit: ChatHit | undefined) => {
    if (!hit) return;
    onClose();
    onOpen(hit);
  };
  const when = (at: number) => new Date(at).toLocaleDateString(language, { day: "numeric", month: "short" });
  return (
    <Modal open={open} onClose={onClose} titleId="chat-search-title" className="command-palette global-chat-search">
      <h2 id="chat-search-title" className="sr-only">{pl ? "Szukaj w rozmowach" : "Search chats"}</h2>
      <div className="palette-search">
        <Icon name="search" />
        <input
          ref={input}
          role="combobox"
          aria-expanded="true"
          aria-controls="chat-search-results"
          aria-activedescendant={hits[index] ? `chat-hit-${index}` : undefined}
          aria-label={pl ? "Szukaj w rozmowach" : "Search chats"}
          placeholder={pl ? "Szukaj we wszystkich rozmowach…" : "Search all chats…"}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") { e.preventDefault(); setIndex((i) => Math.min(i + 1, hits.length - 1)); }
            else if (e.key === "ArrowUp") { e.preventDefault(); setIndex((i) => Math.max(i - 1, 0)); }
            else if (e.key === "Enter") { e.preventDefault(); choose(hits[index]); }
          }}
        />
        <kbd>Esc</kbd>
      </div>
      <ul id="chat-search-results" role="listbox" ref={list} aria-label={pl ? "Wyniki" : "Results"}>
        {hits.map((hit, i) => (
          <li
            key={`${hit.chatId}:${hit.messageId ?? "title"}`}
            id={`chat-hit-${i}`}
            role="option"
            data-index={i}
            aria-selected={i === index}
            className={`chat-hit ${i === index ? "active" : ""}`}
            onMouseMove={() => setIndex(i)}
            onClick={() => choose(hit)}
          >
            <Icon name={hit.role === "assistant" ? "spark" : "message"} />
            <span className="chat-hit-body">
              <strong>{highlight(hit.title, query).map((part, n) => part.match ? <mark key={n}>{part.text}</mark> : part.text)}</strong>
              {hit.snippet && <span className="chat-hit-snippet">{highlight(hit.snippet, query).map((part, n) => part.match ? <mark key={n}>{part.text}</mark> : part.text)}</span>}
            </span>
            <small>{agentName(hit.agent)} · {when(hit.at)}</small>
          </li>
        ))}
        {!hits.length && (
          <li className="palette-empty" role="option" aria-selected="false">
            {failed
              ? (pl ? "Nie udało się wczytać rozmów." : "Could not load chats.")
              : chats === null
                ? (pl ? "Wczytywanie rozmów…" : "Loading chats…")
                : query.trim()
                  ? (pl ? "Brak wyników" : "No results")
                  : (pl ? `Wpisz frazę, aby przeszukać ${chats.length} rozmów.` : `Type to search ${chats.length} chats.`)}
          </li>
        )}
      </ul>
    </Modal>
  );
}
