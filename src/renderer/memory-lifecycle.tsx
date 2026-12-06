import React, { useState } from "react";
import type { Memory } from "../shared";
import { Icon } from "./ui";

export type MemoryState = "live" | "expiring" | "expired" | "superseded";
export type MemoryFilter = "current" | "stale" | "all";

const DAY = 86_400_000;
/** Notes expiring within this window are flagged so they can be renewed in time. */
const EXPIRING_SOON = 7 * DAY;

/** Mirrors the store: superseded or expired notes are no longer used as agent context. */
export function memoryState(memory: Pick<Memory, "expiresAt" | "supersededBy">, now = Date.now()): MemoryState {
  if (memory.supersededBy) return "superseded";
  if (memory.expiresAt) {
    const at = Date.parse(memory.expiresAt);
    if (Number.isFinite(at) && at <= now) return "expired";
    if (Number.isFinite(at) && at - now <= EXPIRING_SOON) return "expiring";
  }
  return "live";
}

export function filterMemory<T extends Pick<Memory, "expiresAt" | "supersededBy">>(rows: T[], filter: MemoryFilter, now = Date.now()): T[] {
  if (filter === "all") return rows;
  return rows.filter((row) => {
    const state = memoryState(row, now);
    const stale = state === "expired" || state === "superseded";
    return filter === "stale" ? stale : !stale;
  });
}

export const EXPIRY_CHOICES = ["never", "7", "30", "90", "custom"] as const;
export type ExpiryChoice = (typeof EXPIRY_CHOICES)[number];

/** ISO expiry for a choice; `custom` uses a yyyy-mm-dd date at the end of that local day. */
export function expiryFor(choice: ExpiryChoice, customDate: string, now = Date.now()): string | null {
  if (choice === "never") return null;
  if (choice === "custom") {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(customDate)) return null;
    const [y, m, d] = customDate.split("-").map(Number);
    return new Date(y!, m! - 1, d!, 23, 59, 59).toISOString();
  }
  return new Date(now + Number(choice) * DAY).toISOString();
}

const tomorrow = () => {
  const d = new Date(Date.now() + DAY);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export function ExpiryField({ pl, disabled, choice, date, onChoice, onDate }: {
  pl: boolean; disabled?: boolean; choice: ExpiryChoice; date: string;
  onChoice: (choice: ExpiryChoice) => void; onDate: (date: string) => void;
}) {
  const labels: Record<ExpiryChoice, string> = pl
    ? { never: "Nigdy", "7": "Za 7 dni", "30": "Za 30 dni", "90": "Za 90 dni", custom: "Wybierz datę…" }
    : { never: "Never", "7": "In 7 days", "30": "In 30 days", "90": "In 90 days", custom: "Pick a date…" };
  return (
    <span className="memory-expiry-field">
      <label>
        {pl ? "Wygasa" : "Expires"}
        <select value={choice} disabled={disabled} onChange={(e) => onChoice(e.target.value as ExpiryChoice)}>
          {EXPIRY_CHOICES.map((value) => <option key={value} value={value}>{labels[value]}</option>)}
        </select>
      </label>
      {choice === "custom" && (
        <input type="date" aria-label={pl ? "Data wygaśnięcia" : "Expiry date"} required min={tomorrow()} value={date} disabled={disabled} onChange={(e) => onDate(e.target.value)} />
      )}
    </span>
  );
}

export function MemoryStateBadge({ memory, pl, language }: { memory: Memory; pl: boolean; language: string }) {
  const state = memoryState(memory);
  if (state === "live" && !memory.expiresAt) return null;
  const date = memory.expiresAt ? new Date(memory.expiresAt).toLocaleDateString(language) : "";
  const text = {
    live: pl ? `Wygasa ${date}` : `Expires ${date}`,
    expiring: pl ? `Wkrótce wygasa · ${date}` : `Expires soon · ${date}`,
    expired: pl ? `Wygasła ${date} · poza kontekstem` : `Expired ${date} · out of context`,
    superseded: pl ? "Zastąpiona nowszą wersją · poza kontekstem" : "Replaced by a newer version · out of context",
  }[state];
  return <span className={`memory-state state-${state}`}><Icon name={state === "superseded" ? "history" : "clock"} />{text}</span>;
}

/** Inline "correct this note": writes a replacement and retires the original in one step. */
export function SupersedeForm({ memory, pl, busy, onSave, onCancel }: {
  memory: Memory; pl: boolean; busy: boolean;
  onSave: (input: { content: string; expiresAt: string | null }) => Promise<void>;
  onCancel: () => void;
}) {
  const [content, setContent] = useState(memory.content);
  const [choice, setChoice] = useState<ExpiryChoice>("never");
  const [date, setDate] = useState("");
  const [failed, setFailed] = useState(false);
  const unchanged = content.trim() === memory.content.trim();
  return (
    <form
      className="memory-supersede"
      onSubmit={(event) => {
        event.preventDefault();
        if (!content.trim() || unchanged) return;
        setFailed(false);
        void onSave({ content: content.trim(), expiresAt: expiryFor(choice, date) }).catch(() => setFailed(true));
      }}
    >
      <label>
        {pl ? "Poprawiona treść" : "Corrected note"}
        <textarea autoFocus required maxLength={20000} value={content} disabled={busy} onChange={(e) => setContent(e.target.value)} />
      </label>
      <div className="form-footer">
        <ExpiryField pl={pl} disabled={busy} choice={choice} date={date} onChoice={setChoice} onDate={setDate} />
        <span className="helper">{pl ? "Stara wersja zostanie zachowana w historii, ale agenci przestaną jej używać." : "The old version stays in history, but agents stop using it."}</span>
        <button type="button" disabled={busy} onClick={onCancel}>{pl ? "Anuluj" : "Cancel"}</button>
        <button className="primary" disabled={busy || unchanged || !content.trim() || (choice === "custom" && !date)}>{pl ? "Zastąp" : "Replace"}</button>
      </div>
      {failed && <p role="alert" className="error-text">{pl ? "Nie udało się zapisać poprawki. Notatka mogła zostać już zastąpiona." : "Could not save the correction. The note may already have been replaced."}</p>}
    </form>
  );
}
